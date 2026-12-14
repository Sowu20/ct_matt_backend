const mongoose = require('mongoose');
const Magasin = require('../models/Magasin');
const Utilisateur = require('../models/Utilisateurs');

exports.creerMagasin = async (req, res) => {
    try {
        const {nom, reference, adresse, ville, telephone} = req.body;

        if (!nom || !reference || !adresse || !ville) {
            return res.status(400).json({
                message: "Veuillez remplir les champs obligatoires"
            });
        }
        const referenceNormalisee = reference.trim().toUpperCase();
        const magasinExistant = await Magasin.findOne({
            reference: referenceNormalisee
        });

        if (magasinExistant) {
            return res.status(400).json({
                message: "La référence ou le magasin existe déjà."
            });
        }

        const nouveauMagasin = new Magasin({
            nom,
            reference: referenceNormalisee,
            adresse,
            ville,
            telephone: telephone || "",
            actif: true
        });

        await nouveauMagasin.save();

        return res.status(201).json({
            message: "Magasin créé avec succès",
            magasin: nouveauMagasin
        });
    } catch (error) {
        console.error("Ereur de création de magasin: ", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette référence de magasin existe déjà.",
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la création du magasin.",
        });
    }
};

exports.listeMagasin = async (req, res) => {
    try {
        const { actif } = req.query;
        const filtre = {};

        if (actif === "true") {
            filtre.actif = true;
        } else if (actif === "false") {
            filtre.actif = false;
        }

        const magasins = await Magasin.find(filtre)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            nombre: magasins.length,
            magasins,
        });
    } catch (error) {
        console.error("Erreur liste magasins :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des magasins.",
        });
    }
};

exports.detailMagasin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du magasin invalide.",
            });
        }

        const magasin = await Magasin.findById(id);

        if (!magasin) {
            return res.status(404).json({
                message: "Magasin introuvable.",
            });
        }

        const nombreVendeurs = await Utilisateur.countDocuments({
            magasin: id,
            role: "vendeur",
        });

        return res.status(200).json({
            magasin,
            nombreVendeurs,
        });
    } catch (error) {
        console.error("Erreur consultation magasin :", error);

        return res.status(500).json({
            message: "Erreur lors de la consultation du magasin.",
        });
    }
};

exports.modifierMagasin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du magasin invalide.",
            });
        }

        const magasin = await Magasin.findById(id);

        if (!magasin) {
            return res.status(404).json({
                message: "Magasin introuvable.",
            });
        }

        const { nom, reference, adresse, ville, telephone } = req.body;

        // Seuls les champs autorisés peuvent être modifiés
        if (nom !== undefined) magasin.nom = nom;
        if (adresse !== undefined) magasin.adresse = adresse;
        if (ville !== undefined) magasin.ville = ville;
        if (telephone !== undefined) magasin.telephone = telephone;

        if (reference !== undefined) {
        const referenceNormalisee = reference.trim().toUpperCase();

        const referenceExistante = await Magasin.findOne({
            reference: referenceNormalisee,
            _id: { $ne: id },
        });

        if (referenceExistante) {
            return res.status(409).json({
                message: "Cette référence est déjà utilisée.",
            });
        }

            magasin.reference = referenceNormalisee;
        }

        await magasin.save();

        return res.status(200).json({
            message: "Magasin modifié avec succès.",
            magasin,
        });
    } catch (error) {
        console.error("Erreur modification magasin :", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette référence est déjà utilisée.",
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la modification du magasin.",
        });
    }
};

exports.desactiverMagasin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du magasin invalide.",
            });
        }

        const magasin = await Magasin.findById(id);

        if (!magasin) {
            return res.status(404).json({
                message: "Magasin introuvable.",
            });
        }

        magasin.actif = false;
        await magasin.save();

        return res.status(200).json({
            message: "Magasin désactivé avec succès.",
        });
    } catch (error) {
        console.error("Erreur désactivation magasin :", error);

        return res.status(500).json({
            message: "Erreur lors de la désactivation du magasin.",
        });
    }
};

exports.activerMagasin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du magasin invalide.",
            });
        }

        const magasin = await Magasin.findById(id);

        if (!magasin) {
            return res.status(404).json({
                message: "Magasin introuvable.",
            });
        }

        magasin.actif = true;
        await magasin.save();

        return res.status(200).json({
            message: "Magasin réactivé avec succès.",
            magasin,
        });
    } catch (error) {
        console.error("Erreur activation magasin :", error);

        return res.status(500).json({
            message: "Erreur lors de la réactivation du magasin.",
        });
    }
};