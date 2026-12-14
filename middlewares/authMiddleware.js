const jwt = require("jsonwebtoken");
const Utilisateur = require("../models/Utilisateurs");
const env = require("../config/env");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Token manquant. Veuillez vous connecter."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Token manquant."
            });
        }

        // Vérification du token
        const decoded = jwt.verify(token, env.jwtSecret);

        // Recherche de l'utilisateur dans la base de données
        const utilisateur = await Utilisateur.findById(decoded.id)
            .select("nom prenom email telephone role statut magasin");

        if (!utilisateur) {
            return res.status(401).json({
                message: "Utilisateur introuvable."
            });
        }

        if (utilisateur.statut !== "actif") {
            return res.status(403).json({
                message: "Votre compte n'est pas actif."
            });
        }

        if (utilisateur.role === "vendeur" && !utilisateur.magasin) {
            return res.status(403).json({
                message: "Aucun magasin ne vous a été attribué."
            });
        }

        // Informations disponibles pour les controllers
        req.utilisateur = {
            _id: utilisateur._id,
            id: utilisateur._id,
            nom: utilisateur.nom,
            prenom: utilisateur.prenom,
            email: utilisateur.email,
            telephone: utilisateur.telephone,
            role: utilisateur.role,
            statut: utilisateur.statut,
            magasin: utilisateur.magasin
        };

        next();

    } catch (error) {
        console.error("Erreur authMiddleware :", error);

        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Token expiré. Veuillez vous reconnecter."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                message: "Token invalide."
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la vérification de l'authentification."
        });
    }
};

module.exports = authMiddleware;