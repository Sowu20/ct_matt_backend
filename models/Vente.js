const mongoose = require('mongoose');

const venteSchema = new mongoose.Schema({
    reference: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        uppercase: true
    },
    vendeur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    },
    nom_client: {
        type: String,
        trim: true
    },
    telephone_client: {
        type: String,
        trim: true
    },
    montant_total: {
        type: Number,
        required: true,
        min: [0],
        validate: {
            validator: Number.isInteger,
            message: "Le montant total doit être un nombre entier"
        }
    },
    mode_paiement: {
        type: String,
        enum: ["especes", "mobile_money", "carte_bancaire"],
        required: true
    },
    statut_paiement: {
        type: String,
        enume: ["paye"],
        default: "paye"
    },
    date_vente: {
        type: Date,
        default: Date.now
    },  
    magasin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Magasin",
        required: true
    },
    caisse: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Caisse",
        required: true
    }
}, { timestamps: true });

const Vente = mongoose.model('Vente', venteSchema);

module.exports = Vente;