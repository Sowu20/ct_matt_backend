const mongoose = require("mongoose");

const verifierObjectId = (...champs) => {
  return (req, res, next) => {
    for (const champ of champs) {
      const valeur = req.params[champ];

      if (!mongoose.Types.ObjectId.isValid(valeur)) {
        return res.status(400).json({
          message: `L'identifiant ${champ} est invalide.`,
        });
      }
    }

    next();
  };
};

module.exports = verifierObjectId;