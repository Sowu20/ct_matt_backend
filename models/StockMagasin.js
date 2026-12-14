const mongoose = require('mongoose');

const stock_magasinSchema = new mongoose.Schema({
     magasin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Magasin",
        required: true
    },
    variante: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Variante_Matelas",
        required: true
    },
    quantite: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "Le stock doit être un nombre entier"
        }
    },
    seuil_alerte: {
        type: Number,
        default: 5,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "Le seuil doit être un nombre entier",
        }
    }
}, { timestamps: true });

stock_magasinSchema.index(
    { magasin: 1, variante: 1 },
    { unique: true }
);

const Stock_Magasin = mongoose.model('Stock_Magasin', stock_magasinSchema);

module.exports = Stock_Magasin;