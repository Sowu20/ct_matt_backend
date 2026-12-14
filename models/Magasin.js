const mongoose = require('mongoose');

const magasinSchema = new mongoose.Schema({
    nom: {
      type: String,
      required: true,
      trim: true
    },

    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    adresse: {
      type: String,
      required: true,
      trim: true
    },

    ville: {
      type: String,
      required: true,
      trim: true
    },

    telephone: {
      type: String,
      trim: true
    },

    actif: {
      type: Boolean,
      default: true
    },
}, { timestamps: true });

const Magasin = mongoose.model('Magasin', magasinSchema);

module.exports = Magasin;