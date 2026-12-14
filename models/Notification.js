const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    destinataire: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    },
    type: {
        type: String,
        enum: [
            "entree_stock",
            "stock_faible",
            "vente",
            "inscription_vendeur",
            "activation_compte",
        ],
        required: true
    },
    titre: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    magasin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Magasin",
        default: null
    },
    vendeur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        default: null
    },
    variante: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Variante_Matelas",
        default: null
    },
    mouvement: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Mouvement_Stock",
        default: null
    },
    lue: {
        type: Boolean,
        default: false
    },
    dateLecture: {
        type: Date,
        default: null
    },
}, { timestamps: true });

notificationSchema.index({
  destinataire: 1,
  lue: 1,
  createdAt: -1,
});

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;