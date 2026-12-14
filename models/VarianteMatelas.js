const mongoose = require('mongoose');

const variante_matelasSchema = new mongoose.Schema({
    modele: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Model_Matelas",
        required: true
    },
    reference: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },
    largeur: {
        type: Number,
        required: true,
        min: [1]
    },
    longueur: {
        type: Number,
        required: true,
        min: [1]
    },
    epaisseur: {
        type: Number,
        required: true,
        min: [1]
    },
    nombre_places: {
        type: Number,
        required: true,
        min: [1]
    },
    prix: {
        type: Number,
        required: true,
        min: [0],
        validate: {
            validator: Number.isInteger,
            message: "Le prix doit être un nombre entier"
        }
    },
    actif: {
        type: Boolean,
        default: true
    }
}, { Timestamp: true });

const Variante_Matelas = mongoose.model('Variante_Matelas', variante_matelasSchema);

module.exports = Variante_Matelas;