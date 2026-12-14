const mongoose = require('mongoose');

const mouvement_stockSchema = new mongoose.Schema({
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
    utilisateur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    },
    type: {
        type: String,
        enum: ["entree", "sortie", "correction"],
        required: true
    },
    motif: {
        type: String,
        enum: [
            "approvisionnement",
            "retour_client",
            "vente",
            "correction_inventaire",
            "annulation_vente",
            "autre"
        ],
        required: true
    },
    quantite: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: "La quantité doit être un nombre entier"
        }
    },
    stockAvant: {
        type: Number,
        required: true,
        min: 0
    },
    stockApres: {
        type: Number,
        required: true,
        min: 0
    },
    commentaire: {
        type: String,
        default: "",
        trim: true
    },
    vente: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vente",
        default: null
    },
}, { timestamps: true });

const Mouvement_Stock = mongoose.model('Mouvement_Stock', mouvement_stockSchema);

module.exports = Mouvement_Stock;