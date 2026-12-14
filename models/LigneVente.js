const mongoose = require('mongoose');

const ligne_venteSchema = new mongoose.Schema({
    vente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vente",
      required: true
    },
    variante: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VarianteMatelas",
      required: true
    },
    reference_modele: {
      type: String,
      required: true,
    },
    nom_modele: {
      type: String,
      required: true,
    },
    reference_variante: {
      type: String,
      required: true,
    },
    largeur: {
      type: Number,
      required: true,
    },
    longueur: {
      type: Number,
      required: true,
    },
    epaisseur: {
      type: Number,
      required: true,
    },
    nombrePlaces: {
      type: Number,
      required: true,
    },
    prix_unitaire: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Le prix doit être un nombre entier",
      }
    },
    quantite: {
      type: Number,
      required: true,
      min: [1, "La quantité doit être au moins égale à 1"],
      validate: {
        validator: Number.isInteger,
        message: "La quantité doit être un nombre entier",
      }
    },
    sous_total: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Le sous-total doit être un nombre entier",
      }
    },
}, { timestamps: true });

const Ligne_Vente = mongoose.model('Ligne_Vente', ligne_venteSchema);

module.exports = Ligne_Vente;