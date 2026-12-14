const Magasin = require("../models/Magasin");

const magasinMiddleware = async (req, res, next) => {
  try {
    if (!req.utilisateur || !req.utilisateur.magasin) {
      return res.status(403).json({
        message: "Aucun magasin n'est affecté à votre compte."
      });
    }

    const magasinId = req.utilisateur.magasin._id || req.utilisateur.magasin;
    const magasin = await Magasin.findById(magasinId);

    if (!magasin) {
      return res.status(404).json({
        message: "Le magasin affecté à votre compte est introuvable."
      });
    }

    if (!magasin.actif) {
      return res.status(403).json({
        message: "Votre magasin est actuellement désactivé."
      });
    }

    req.magasin = magasin;

    next();
  } catch (erreur) {
    console.error("Erreur magasinMiddleware :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la vérification du magasin."
    });
  }
};

module.exports = magasinMiddleware;