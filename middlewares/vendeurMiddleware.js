const vendeurMiddleware = (req, res, next) => {
  try {
    if (!req.utilisateur) {
      return res.status(401).json({
        message: "Vous devez être connecté."
      });
    }

    if (req.utilisateur.role !== "vendeur") {
      return res.status(403).json({
        message: "Accès réservé aux vendeurs."
      });
    }

    if (!req.utilisateur.magasin) {
      return res.status(403).json({
        message: "Aucun magasin n'est affecté à votre compte."
      });
    }

    next();
  } catch (erreur) {
    console.error("Erreur vendeurMiddleware :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la vérification des autorisations."
    });
  }
};

module.exports = vendeurMiddleware;