module.exports = async (req, res, next) => {
    if (!req.utilisateur) {
        return res.status(401).json({
            message: "Authentification requise"
        });
    }

    if (req.utilisateur.role !== "admin") {
        return res.status(403).json({
            message: "Accès réservé à l'administrateur"
        });
    }

    next();
};