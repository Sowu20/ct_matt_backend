const mongoose = require('mongoose');

const modele_matelasSchema = new mongoose.Schema({
    reference: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },
    nom: {
        type: String,
        required: true,
        trime: true
    },
    description: {
        type: String,
        trim: true,
    },
    marque: {
        type: String,
        trim: true
    },
    categorie: {
        type: String,
        trim: true
    },
    image: {
        type: String
    },
    actif: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const Modele_Matelas = mongoose.model('Model_Matelas', modele_matelasSchema);

module.exports = Modele_Matelas;