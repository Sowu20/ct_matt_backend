const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Récupérer les notifications de l'utilisateur connecté
exports.listerMesNotifications = async (req, res) => {
  try {
    const utilisateurId = req.utilisateur.id;

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limite = Math.min(Math.max(parseInt(req.query.limite) || 20, 1), 100);
    const skip = (page - 1) * limite;

    const filtre = { destinataire: utilisateurId };

    const [notifications, total, nonLues] = await Promise.all([
      Notification.find(filtre)
        .populate("magasin", "nom reference")
        .populate("vendeur", "nom prenom")
        .populate("variante", "reference largeur longueur epaisseur")
        .populate("mouvement")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limite),

      Notification.countDocuments(filtre),

      Notification.countDocuments({
        ...filtre,
        lue: false,
      })
    ]);

    return res.status(200).json({
      succes: true,
      total,
      nonLues,
      page,
      limite,
      nombrePages: Math.ceil(total / limite),
      notifications
    });
  } catch (erreur) {
    console.error("Erreur liste notifications :", erreur);

    return res.status(500).json({
      succes: false,
      message: "Erreur lors de la récupération des notifications.",
    });
  }
};

// Récupérer uniquement le nombre de notifications non lues
exports.compterNotificationsNonLues = async (req, res) => {
  try {
    const nonLues = await Notification.countDocuments({
      destinataire: req.utilisateur.id,
      lue: false,
    });

    return res.status(200).json({
      succes: true,
      nonLues
    });
  } catch (erreur) {
    console.error("Erreur compteur notifications :", erreur);

    return res.status(500).json({
      succes: false,
      message: "Impossible de compter les notifications."
    });
  }
};

// Marquer une notification comme lue
exports.marquerNotificationCommeLue = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        succes: false,
        message: "Identifiant de notification invalide."
      });
    }

    const notification = await Notification.findOne({
      _id: id,
      destinataire: req.utilisateur.id
    });

    if (!notification) {
      return res.status(404).json({
        succes: false,
        message: "Notification introuvable.",
      });
    }

    if (!notification.lue) {
      notification.lue = true;
      notification.dateLecture = new Date();
      await notification.save();
    }

    return res.status(200).json({
      succes: true,
      message: "Notification marquée comme lue.",
      notification
    });
  } catch (erreur) {
    console.error("Erreur lecture notification :", erreur);

    return res.status(500).json({
      succes: false,
      message: "Impossible de modifier cette notification.",
    });
  }
};

// Marquer toutes les notifications comme lues
exports.marquerToutesCommeLues = async (req, res) => {
  try {
    const resultat = await Notification.updateMany(
      {
        destinataire: req.utilisateur.id,
        lue: false
      },
      {
        $set: {
          lue: true,
          dateLecture: new Date()
        },
      }
    );

    return res.status(200).json({
      succes: true,
      message: "Toutes les notifications ont été marquées comme lues.",
      nombreModifiees: resultat.modifiedCount
    });
  } catch (erreur) {
    console.error("Erreur lecture globale notifications :", erreur);

    return res.status(500).json({
      succes: false,
      message: "Impossible de modifier les notifications."
    });
  }
};