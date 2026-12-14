const { Timestamp } = require('mongodb');
const mongoose = require('mongoose');

const historiquePrixSchema = new mongoose.Schema({
    variante: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "VarianteMatelas",
        required: true
    },
    ancien_prix: {
        type: Number,
        required: true,
        min: 0
    },
    nouveau_prix: {
        type: Number,
        required: true,
        min: 0
    },
    modifier_par: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    }
}, { Timestamp: true });

const Historique_Prix = mongoose.model('Historique_Prix', historiquePrixSchema);

module.exports = Historique_Prix;