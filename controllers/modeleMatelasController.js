const mongoose = require('mongoose');
const ModeleMatelas = require('../models/ModeleMatelas');
const VarianteMatelas = require('../models/VarianteMatelas');

exports.creerModele = async (req, res) => {
    try {
        const { nom, reference, description, marque, categorie, image } = req.body;

        if (!nom || !reference) {
            return res.status(400).json({
                message: "Le nom et la référence sont obligatoires"
            });
        }

        const referenceNormalise = reference.trim().toUpperCase();
        const modeleExistant = await ModeleMatelas.findOne({
           reference: referenceNormalise 
        });

        if (modeleExistant) {
            return res.status(400).json({
                message: "Cette référence de modèle existe déjà"
            });
        }

        const nouveauModele = await ModeleMatelas.create({
            nom: nom.trim(),
            reference: referenceNormalise,
            description: description || "",
            marque: marque || "",
            categorie: categorie || "",
            image: image || "",
            actif: true
        });

        return res.status(201).json({
            message: "Modèle de matelas créé avec succès.",
            modele: nouveauModele
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette référence de modèle existe déjà.",
            });
        }

        console.error("Erreur creerModele :", error);

        return res.status(500).json({
            message: "Erreur lors de la création du modèle.",
        });
    }
};

exports.listeModeles = async (req, res) => {
    try {
        const filtre = {};

        if (req.query.actif === "true") {
            filtre.actif = true;
        } else if (req.query.actif === "false") {
            filtre.actif = false;
        }

        if (req.query.recherche) {
            const recherche = req.query.recherche.trim();
            const rechercheSecurise = recherche.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const expression = new RegExp(rechercheSecurise);

            filtre.$or = [
                { nom: expression },
                { reference: expression },
                { marque: expression },
            ];
        }

        const modeles = await ModeleMatelas.find(filtre).sort({
            createdAt: -1
        });

        return res.status(200).json({
            nombre: modeles.length,
            modeles
        });
    } catch (error) {
        console.error("Erreur listerModeles :", erreur);

        return res.status(500).json({
            message: "Erreur lors de la récupération des modèles."
        });
    }
};

exports.detailModele = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du modèle invalide.",
            });
        }

        const modele = await ModeleMatelas.findById(id);

        if (!modele) {
            return res.status(404).json({
                message: "Modèle de matelas introuvable.",
            });
        }

        const nombreVariantes = await VarianteMatelas.countDocuments({
            modele: id,
        });

        return res.status(200).json({
            modele,
            nombreVariantes,
        });
    } catch (error) {
        console.error("Erreur obtenirModele :", erreur);

        return res.status(500).json({
            message: "Erreur lors de la récupération du modèle.",
        });
    }
};

exports.modifierModele = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du modèle invalide."
            });
        }

        const modele = await ModeleMatelas.findById(id);

        if (!modele) {
            return res.status(404).json({
                message: "Modèle de matelas introuvable."
            });
        }

        const champsAutorises = [
            "nom",
            "reference",
            "description",
            "marque",
            "categorie",
            "image"
        ];

        champsAutorises.forEach((champ) => {
            if (req.body[champ] !== undefined) {
                modele[champ] =
                typeof req.body[champ] === "string"
                    ? req.body[champ].trim()
                    : req.body[champ];
            }
        });

        if (modele.reference) {
            modele.reference = modele.reference.toUpperCase();

            const referenceExistante = await ModeleMatelas.findOne({
                reference: modele.reference,
                _id: { $ne: id }
            });

            if (referenceExistante) {
                return res.status(409).json({
                    message: "Cette référence est déjà utilisée par un autre modèle."
                });
            }
        }

        await modele.save();

        return res.status(200).json({
            message: "Modèle modifié avec succès.",
            modele
        });
    } catch (error) {
        if (erreur.code === 11000) {
            return res.status(409).json({
                message: "Cette référence est déjà utilisée."
            });
        }

        console.error("Erreur modifierModele :", erreur);

        return res.status(500).json({
            message: "Erreur lors de la modification du modèle."
        });
    }
};

exports.archiverModele = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du modèle invalide."
            });
        }

        const modele = await ModeleMatelas.findById(id);

        if (!modele) {
            return res.status(404).json({
                message: "Modèle de matelas introuvable."
            });
        }

        modele.actif = false;
        await modele.save();

        return res.status(200).json({
            message: "Modèle archivé avec succès.",
            modele
        });
    } catch (error) {
        console.error("Erreur archiverModele :", erreur);

        return res.status(500).json({
            message: "Erreur lors de l'archivage du modèle."
        });
    }
};

exports.reactiverModele = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant du modèle invalide."
            });
        }

        const modele = await ModeleMatelas.findById(id);

        if (!modele) {
            return res.status(404).json({
                message: "Modèle de matelas introuvable."
            });
        }

        modele.actif = true;
        await modele.save();

        return res.status(200).json({
            message: "Modèle réactivé avec succès.",
            modele
        });
    } catch (error) {
         console.error("Erreur reactiverModele :", erreur);

        return res.status(500).json({
            message: "Erreur lors de la réactivation du modèle."
        });
    }
};