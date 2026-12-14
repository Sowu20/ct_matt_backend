const Utilisateur = require('../models/Utilisateurs');
const Magasin = require('../models/Magasin');
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const genererToken = (utilisateur) => {
    return jwt.sign(
        {
            id: utilisateur._id,
            role: utilisateur.role,
            magasin: utilisateur.magasin
        },
         env.jwtSecret,
        {
            expiresIn: env.jwtExpiresIn || "1d"
        }
    );
};

exports.inscription = async (req, res) => {
    try {
        const { nom, prenom, email, telephone, motDePasse, magasin } = req.body;
        if (typeof nom !== "string" || !nom.trim() ||
            typeof prenom !== "string" || !prenom.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof telephone !== "string" || !telephone.trim() ||
            !motDePasse ||
            !magasin || typeof magasin.nom !== "string" ||
            typeof magasin.reference !== "string" ||
            typeof magasin.adresse !== "string" ||
            typeof magasin.ville !== "string" ||
            !magasin.nom.trim() || !magasin.reference.trim() ||
            !magasin.adresse.trim() || !magasin.ville.trim()) {
            return res.status(400).json({
                message: "Les informations du vendeur et de son magasin sont obligatoires."
            });
        }

        if (typeof motDePasse !== "string" || motDePasse.length < 8) {
            return res.status(400).json({
                message: "Le mot de passe doit contenir au moins 8 caractères."
            });
        }

        const referenceNormalisee = magasin.reference.trim().toUpperCase();
        const utilisateurExistant = await Utilisateur.findOne({
            email: email.toLowerCase().trim()
        });

        if (utilisateurExistant) {
            return res.status(400).json({
                message: "Cette adresse e-mail est déjà utilisé"
            })
        };

        const magasinExistant = await Magasin.findOne({
            reference: referenceNormalisee
        });

        if (magasinExistant) {
            return res.status(409).json({
                message: "Cette référence de magasin existe déjà."
            });
        }

        const administrateurs = await Utilisateur.find({
            role: "admin",
            statut: "actif"
        }).select("_id");

        if (administrateurs.length === 0) {
            return res.status(503).json({
                message: "Aucun administrateur actif ne peut recevoir la notification d'inscription."
            });
        }

        const nouveauMagasin = new Magasin({
            nom: magasin.nom,
            reference: referenceNormalisee,
            adresse: magasin.adresse,
            ville: magasin.ville,
            telephone: magasin.telephone || "",
            actif: true
        });
        await nouveauMagasin.save();

        const nouvelUtilisateur = new Utilisateur({
            nom,
            prenom,
            email,
            telephone,
            motDePasse,
            role: "vendeur",
            statut: "en_attente",
            magasin: nouveauMagasin._id
        });
        try {
            await nouvelUtilisateur.save();

            const notifications = administrateurs.map((admin) => ({
                destinataire: admin._id,
                type: "inscription_vendeur",
                titre: "Nouvelle inscription vendeur",
                message: `${nouvelUtilisateur.prenom} ${nouvelUtilisateur.nom} attend l'activation de son compte.`,
                magasin: nouveauMagasin._id,
                vendeur: nouvelUtilisateur._id
            }));
            await Notification.insertMany(notifications);
        } catch (error) {
            await Promise.all([
                Notification.deleteMany({
                    vendeur: nouvelUtilisateur._id,
                    type: "inscription_vendeur"
                }),
                Utilisateur.deleteOne({ _id: nouvelUtilisateur._id }),
                Magasin.deleteOne({ _id: nouveauMagasin._id })
            ]);
            throw error;
        }

        return res.status(201).json({
            message: "Inscription réussie. Votre compte est en attente d'activation par l'administrateur.",
            utilisateur: {
                id: nouvelUtilisateur._id,
                nom: nouvelUtilisateur.nom,
                prenom: nouvelUtilisateur.prenom,
                email: nouvelUtilisateur.email,
                telephone: nouvelUtilisateur.telephone,
                role: nouvelUtilisateur.role,
                statut: nouvelUtilisateur.statut,
                magasin: nouveauMagasin
            },
            magasin: nouveauMagasin
        });
    } catch (error) {
        console.error("Erreur inscription :", error);

        if (error.code === 11000) {
            const champDuplique = Object.keys(error.keyPattern || {})[0];
            return res.status(409).json({
                message: champDuplique === "reference"
                    ? "Cette référence de magasin existe déjà."
                    : "Cette adresse email est déjà utilisée.",
            });
        }

        return res.status(500).json({
        message: "Erreur lors de l'inscription.",
        });
    }
};

exports.connexion = async (req, res) => {
    try {
        const { email, motDePasse } = req.body;

        if (!email || !motDePasse) {
            return res.status(400).json({
                message: "Veuillez rensigner l'email et le mot de passe."
            });
        }

        const utilisateur = await Utilisateur.findOne({
            email: email.toLowerCase().trim(),
        }).select("+motDePasse");

        if (!utilisateur) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        const motdePasseValide = await utilisateur.verifierMotDePasse(motDePasse);

        if (!motdePasseValide) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        if (utilisateur.statut === "en_attente") {
            return res.status(403).json({
                message: "Votre compte est en attente d'activation par l'administrateur."
            });
        }

        if (utilisateur.statut === "desactive") {
            return res.status(403).json({
                message: "Votre compte est désactivé.",
            });
            }

            if (utilisateur.role === "vendeur" && !utilisateur.magasin) {
            return res.status(403).json({
                    message: "Aucun magasin n'est associé à votre compte.",
            });
        }

        const token = genererToken(utilisateur);

        return res.status(200).json({
            message: "Connexion réussie",
            token: token,
            utilisateur: {
                id: utilisateur._id,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                email: utilisateur.email,
                telephone: utilisateur.telephone,
                role: utilisateur.role,
                statut: utilisateur.statut,
                magasin: utilisateur.magasin
            }
        });
    } catch (error) {
        console.error("Erreur connexion :", error);

        return res.status(500).json({
        message: "Erreur lors de la connexion.",
        });
    }
};

exports.profil = async (req, res) => {
    try {
        const utilisateur = await Utilisateur.findById(req.utilisateur.id)
            .select("-motDePasse")
            .populate("magasin", "nom reference ville");

        if (!utilisateur) {
            return res.status(404).json({
                message: "Utilisateur introuvable.",
            });
        }

        return res.status(200).json({
            utilisateur,
        });
    } catch (error) {
        console.error("Erreur profil :", error);

        return res.status(500).json({
        message: "Erreur lors de la récupération du profil.",
        });
    }
};