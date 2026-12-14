const mongoose = require('mongoose');
const Utilisateur = require('../models/Utilisateurs');
const Magasin = require('../models/Magasin');
const Notification = require('../models/Notification');

exports.listeUtilisateurs = async (req, res) => {
    try {
        const utilisateurs = await Utilisateur.find()
            .select("-motDePasse")
            .populate("magasin", "nom reference ville")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            nombre: utilisateurs.length,
            utilisateurs
        });
    } catch (error) {
        console.error("Erreur liste utilisateurs :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des utilisateurs.",
        });
    }
};

exports.detailUtilisateur = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "L'identifiant de l'utilisateur est invalide"
            });
        }

        const utilisateur = await Utilisateur.findById(id)
            .select("-motDePasse")
            .populate("magasin", "nom reference ville");

        if (!utilisateur) {
            return res.status(404).json({
                message: "Utilisateur introuvable"
            });
        }

        return res.status(200).json({ utilisateur });
    } catch (error) {
        console.error("Erreur détail de l'utilisateur :", error);

        return res.status(500).json({
            message: "Erreur lors de la consultation.",
        });
    }
};

exports.activerVendeur = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant utilisateur invalide.",
      });
    }

    const utilisateur = await Utilisateur.findById(id);

    if (!utilisateur) {
      return res.status(404).json({
        message: "Utilisateur introuvable.",
      });
    }

    if (utilisateur.role !== "vendeur") {
      return res.status(400).json({
        message: "Cette opération concerne uniquement les vendeurs.",
      });
    }

    if (!utilisateur.magasin) {
      return res.status(400).json({
        message: "Ce vendeur n'a pas de magasin associé à son compte.",
      });
    }

    const magasin = await Magasin.findOne({
      _id: utilisateur.magasin,
      actif: true,
    });

    if (!magasin) {
      return res.status(400).json({
        message: "Le magasin du vendeur est introuvable ou désactivé.",
      });
    }

    const changementStatut = utilisateur.statut !== "actif";
    if (changementStatut) {
      const notification = await Notification.create({
        destinataire: utilisateur._id,
        type: "activation_compte",
        titre: "Votre compte est actif",
        message: "Votre compte vendeur a été activé. Vous pouvez maintenant vous connecter.",
        magasin: magasin._id,
        vendeur: utilisateur._id
      });

      utilisateur.statut = "actif";
      try {
        await utilisateur.save();
      } catch (error) {
        await Notification.deleteOne({ _id: notification._id });
        throw error;
      }
    }

    return res.status(200).json({
      message: "Le compte du vendeur a été activé.",
      utilisateur: {
        id: utilisateur._id,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        statut: utilisateur.statut,
      },
    });
  } catch (error) {
    console.error("Erreur activation vendeur :", error);

    return res.status(500).json({
      message: "Erreur lors de l'activation du vendeur.",
    });
  }
};

exports.desactiverUtilisateur = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant utilisateur invalide.",
      });
    }

    if (id === String(req.utilisateur.id)) {
      return res.status(400).json({
        message: "Vous ne pouvez pas désactiver votre propre compte.",
      });
    }

    const utilisateur = await Utilisateur.findById(id);

    if (!utilisateur) {
      return res.status(404).json({
        message: "Utilisateur introuvable.",
      });
    }

    utilisateur.statut = "desactive";

    await utilisateur.save();

    return res.status(200).json({
      message: "Utilisateur désactivé avec succès.",
    });
  } catch (error) {
    console.error("Erreur désactivation :", error);

    return res.status(500).json({
      message: "Erreur lors de la désactivation.",
    });
  }
};

exports.modifierUtilisateur = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, prenom, email, telephone } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant utilisateur invalide.",
      });
    }

    const utilisateur = await Utilisateur.findById(id);

    if (!utilisateur) {
      return res.status(404).json({
        message: "Utilisateur introuvable.",
      });
    }

    if (nom !== undefined) utilisateur.nom = nom;
    if (prenom !== undefined) utilisateur.prenom = prenom;
    if (telephone !== undefined) utilisateur.telephone = telephone;

    if (email !== undefined) {
      const emailNormalise = email.toLowerCase().trim();

      const emailExistant = await Utilisateur.findOne({
        email: emailNormalise,
        _id: { $ne: id },
      });

      if (emailExistant) {
        return res.status(409).json({
          message: "Cette adresse email est déjà utilisée.",
        });
      }

      utilisateur.email = emailNormalise;
    }

    await utilisateur.save();

    return res.status(200).json({
      message: "Informations modifiées avec succès.",
      utilisateur: {
        id: utilisateur._id,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        telephone: utilisateur.telephone,
        role: utilisateur.role,
        statut: utilisateur.statut,
      },
    });
  } catch (error) {
    console.error("Erreur modification utilisateur :", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Cette adresse email est déjà utilisée.",
      });
    }

    return res.status(500).json({
      message: "Erreur lors de la modification.",
    });
  }
};

exports.monProfil = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findById(
      req.utilisateur.id
    )
      .select("-motDePasse")
      .populate("magasin", "nom reference adresse ville telephone");

    if (!utilisateur) {
      return res.status(404).json({
        message: "Utilisateur introuvable.",
      });
    }

    return res.status(200).json({ utilisateur });
  } catch (error) {
    console.error("Erreur récupération profil :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération du profil.",
    });
  }
};