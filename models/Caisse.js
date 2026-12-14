const mongoose = require('mongoose');

const caisseSchema = new mongoose.Schema({
    magasin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Magasin",
        required: true
    },
    ouvertPar: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    },
    fermeePar: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        default: null
    },
    dateOuverture: {
        type: Date,
        required: true
    },
    dateFermeture: {
        type: Date,
        default: null
    },
    fondInitial: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "Le fond initial doit être un nombre entier."
        }
    },
    nombreVentes: {
        type: Number,
        default: 0,
        min: 0
    },
    totalEspecesEncaissees: {
        type: Number,
        default: null,
        min: 0
    },
    totalMobileMoney: {
        type: Number,
        default: 0,
        min: 0
    },
    totalCarteBancaire: {
        type: Number,
        default: 0,
        min: 0
    },
    montantAttendu: {
      type: Number,
      default: null,
      min: 0,
    },
    montantCompte: {
        type: Number,
        default: null,
        min: 0
    },
    ecart: {
        type: Number,
        default: null
    },
    observations: {
        type: String,
        default: "",
        trim: true
    },
    statut: {
        type: String,
        enum: ["ouverte", "fermee"],
        default: "ouverte"
    }
});

caisseSchema.index(
  { magasin: 1 },
  {
    unique: true,
    partialFilterExpression: { statut: "ouverte" },
  }
);

// Facilite la consultation de l'historique des caisses d'un magasin
caisseSchema.index({ magasin: 1, dateOuverture: -1 });

const Caisse = mongoose.model("Caisse", caisseSchema);

module.exports = Caisse;