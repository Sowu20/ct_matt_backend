const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const utilisateurSchema = new mongoose.Schema({
    nom: {
        type: String,
        required: true,
        trim: true
    },
    prenom: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    telephone: {
        type: String,
        required: true,
        trim: true
    },
    motDePasse: {
        type: String,
        required: true,
        select: false
    },
    role: {
        type: String,
        enum: ["admin", "vendeur"],
        default: "vendeur"
    },
    statut: {
        type: String,
        enum: ["en_attente", "actif", "desactive"],
        default: "en_attente"
    },
    magasin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Magasin",
        default: null,
    },
}, { timestamps: true });

utilisateurSchema.pre("save", async function () {
    if (!this.isModified("motDePasse"))
        return;

    const salt = await bcrypt.genSalt(12);
    this.motDePasse = await bcrypt.hash(this.motDePasse, salt);
});

utilisateurSchema.methods.verifierMotDePasse = async function (
  motDePasse
) {
  return bcrypt.compare(motDePasse, this.motDePasse);
};

const Utilisateur = mongoose.model('Utilisateur', utilisateurSchema);

module.exports = Utilisateur;