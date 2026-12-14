const mongoose = require('mongoose');
const MouvementStock = require('../models/MouvementStock');

const construireFiltres = (query) => {
  const filtre = {};

  const typesAutorises = ["entree", "sortie", "correction"];

  const motifsAutorises = [
    "approvisionnement",
    "retour_client",
    "vente",
    "correction_inventaire",
    "annulation_vente",
    "autre",
  ];

  if (query.type) {
    if (!typesAutorises.includes(query.type)) {
      throw new Error("TYPE_INVALIDE");
    }

    filtre.type = query.type;
  }

  if (query.motif) {
    if (!motifsAutorises.includes(query.motif)) {
      throw new Error("MOTIF_INVALIDE");
    }

    filtre.motif = query.motif;
  }

  if (query.variante) {
    if (!mongoose.Types.ObjectId.isValid(query.variante)) {
      throw new Error("VARIANTE_INVALIDE");
    }

    filtre.variante = query.variante;
  }

  if (query.dateDebut || query.dateFin) {
    filtre.createdAt = {};

    if (query.dateDebut) {
      const debut = new Date(query.dateDebut);

      if (Number.isNaN(debut.getTime())) {
        throw new Error("DATE_INVALIDE");
      }

      filtre.createdAt.$gte = debut;
    }

    if (query.dateFin) {
      const fin = new Date(query.dateFin);

      if (Number.isNaN(fin.getTime())) {
        throw new Error("DATE_INVALIDE");
      }

      fin.setHours(23, 59, 59, 999);
      filtre.createdAt.$lte = fin;
    }

    if (
      filtre.createdAt.$gte &&
      filtre.createdAt.$lte &&
      filtre.createdAt.$gte > filtre.createdAt.$lte
    ) {
      throw new Error("PERIODE_INVALIDE");
    }
  }

  return filtre;
};

const requeteMouvements = (filtre) => {
  return MouvementStock.find(filtre)
    .populate("magasin", "nom reference ville")
    .populate({
      path: "variante",
      select:
        "reference largeur longueur epaisseur nombrePlaces prix modele",
      populate: {
        path: "modele",
        select: "nom reference marque",
      },
    })
    .populate("utilisateur", "nom prenom email role")
    .populate("vente", "reference montantTotal dateVente")
    .sort({ createdAt: -1 });
};

const obtenirPagination = (query) => {
  const page = Number(query.page || 1);
  const limite = Number(query.limite || 20);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limite) ||
    page < 1 ||
    limite < 1 ||
    limite > 100
  ) {
    throw new Error("PAGINATION_INVALIDE");
  }

  return {
    page,
    limite,
    saut: (page - 1) * limite,
  };
};

// Gestion des erreurs de filtres
const gererErreurFiltres = (erreur, res) => {
  const messages = {
    TYPE_INVALIDE: "Type de mouvement invalide.",
    MOTIF_INVALIDE: "Motif de mouvement invalide.",
    VARIANTE_INVALIDE: "Identifiant de variante invalide.",
    DATE_INVALIDE: "Format de date invalide.",
    PERIODE_INVALIDE: "La date de début doit précéder la date de fin.",
    PAGINATION_INVALIDE: "Paramètres de pagination invalides.",
  };

  if (messages[erreur.message]) {
    return res.status(400).json({
      message: messages[erreur.message],
    });
  }

  console.error(erreur);

  return res.status(500).json({
    message: "Erreur lors de la récupération des mouvements.",
  });
};

exports.listerMesMouvements = async (req, res) => {
  try {
    const filtre = construireFiltres(req.query);
    filtre.magasin = req.magasin._id;

    const { page, limite, saut } =
      obtenirPagination(req.query);

    const [mouvements, total] = await Promise.all([
      requeteMouvements(filtre)
        .skip(saut)
        .limit(limite),

      MouvementStock.countDocuments(filtre),
    ]);

    return res.status(200).json({
      magasin: req.magasin.nom,
      total,
      page,
      limite,
      nombrePages: Math.ceil(total / limite),
      mouvements,
    });
  } catch (erreur) {
    return gererErreurFiltres(erreur, res);
  }
};

exports.listerTousLesMouvements = async (req, res) => {
  try {
    const filtre = construireFiltres(req.query);

    if (req.query.magasin) {
      if (!mongoose.Types.ObjectId.isValid(req.query.magasin)) {
        return res.status(400).json({
          message: "Identifiant de magasin invalide.",
        });
      }

      filtre.magasin = req.query.magasin;
    }

    const { page, limite, saut } =
      obtenirPagination(req.query);

    const [mouvements, total] = await Promise.all([
      requeteMouvements(filtre)
        .skip(saut)
        .limit(limite),

      MouvementStock.countDocuments(filtre),
    ]);

    return res.status(200).json({
      total,
      page,
      limite,
      nombrePages: Math.ceil(total / limite),
      mouvements,
    });
  } catch (erreur) {
    return gererErreurFiltres(erreur, res);
  }
};

exports.obtenirMouvement = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de mouvement invalide.",
      });
    }

    const filtre = { _id: id };

    if (req.utilisateur.role === "vendeur") {
      filtre.magasin = req.magasin._id;
    }

    const mouvement = await MouvementStock.findOne(filtre)
      .populate("magasin", "nom reference ville")
      .populate({
        path: "variante",
        select:
          "reference largeur longueur epaisseur nombrePlaces prix modele",
        populate: {
          path: "modele",
          select: "nom reference marque",
        },
      })
      .populate("utilisateur", "nom prenom email role")
      .populate("vente", "reference montantTotal dateVente");

    if (!mouvement) {
      return res.status(404).json({
        message: "Mouvement introuvable.",
      });
    }

    return res.status(200).json({
      mouvement,
    });
  } catch (erreur) {
    console.error("Erreur obtenirMouvement :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération du mouvement.",
    });
  }
};