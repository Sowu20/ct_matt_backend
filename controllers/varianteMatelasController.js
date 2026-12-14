const mongoose = require('mongoose');
const VarianteMatelas = require('../models/VarianteMatelas');
const ModeleMatelas = require('../models/ModeleMatelas');
const StockMagasin = require('../models/StockMagasin');
const HistoriquePrix = require('../models/HistoriquePrix');

const verifierValeursNumeriques = (donnees) => {
  const champsPositifs = [
    "largeur",
    "longueur",
    "epaisseur",
    "nombre_places",
  ];

  for (const champ of champsPositifs) {
    if (donnees[champ] !== undefined) {
      const valeur = Number(donnees[champ]);

      if (!Number.isFinite(valeur) || valeur <= 0) {
        return `Le champ ${champ} doit être un nombre positif.`;
      }

      if (
        champ === "nombre_places" &&
        !Number.isInteger(valeur)
      ) {
        return "Le nombre de places doit être un nombre entier.";
      }
    }
  }

  if (donnees.prix !== undefined) {
    const prix = Number(donnees.prix);

    if (
      !Number.isInteger(prix) ||
      prix < 0
    ) {
      return "Le prix doit être un nombre entier positif ou nul.";
    }
  }

  return null;
};

exports.creerVariante = async (req, res) => {
  try {
    const {modele, reference, largeur, longueur, epaisseur, nombre_places, prix} = req.body;

    if (!modele || !reference || largeur === undefined || longueur === undefined || epaisseur === undefined || nombre_places === undefined || prix === undefined) {
      return res.status(400).json({
        message: "Tous les champs obligatoires doivent être renseignés.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(modele)) {
      return res.status(400).json({
        message: "Identifiant du modèle invalide."
      });
    }

    const erreurValeurs = verifierValeursNumeriques({
      largeur,
      longueur,
      epaisseur,
      nombre_places,
      prix
    });

    if (erreurValeurs) {
      return res.status(400).json({
        message: erreurValeurs,
      });
    }

    const modeleExistant = await ModeleMatelas.findById(modele);

    if (!modeleExistant || !modeleExistant.actif) {
      return res.status(400).json({
        message: "Le modèle sélectionné est introuvable ou archivé."
      });
    }

    const referenceNormalisee = reference.trim().toUpperCase();

    const varianteExistante = await VarianteMatelas.findOne({
      reference: referenceNormalisee
    });

    if (varianteExistante) {
      return res.status(409).json({
        message: "Cette référence de variante existe déjà."
      });
    }

    const variante = await VarianteMatelas.create({
      modele,
      reference: referenceNormalisee,
      largeur: Number(largeur),
      longueur: Number(longueur),
      epaisseur: Number(epaisseur),
      nombre_places: Number(nombre_places),
      prix: Number(prix),
      actif: true
    });

    return res.status(201).json({
      message: "Variante créée avec succès.",
      variante
    });
  } catch (erreur) {
    if (erreur.code === 11000) {
      return res.status(409).json({
        message: "Cette référence de variante existe déjà."
      });
    }

    console.error("Erreur creerVariante :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la création de la variante."
    });
  }
};

exports.listerVariantes = async (req, res) => {
  try {
    const filtre = {};

    if (req.query.actif === "true") {
      filtre.actif = true;
    } else if (req.query.actif === "false") {
      filtre.actif = false;
    }

    if (req.query.modele) {
      if (!mongoose.Types.ObjectId.isValid(req.query.modele)) {
        return res.status(400).json({
          message: "Identifiant du modèle invalide."
        });
      }

      filtre.modele = req.query.modele;
    }

    if (req.query.recherche) {
      const rechercheSecurisee = req.query.recherche.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filtre.reference = new RegExp(rechercheSecurisee, "i");
    }

    const variantes = await VarianteMatelas.find(filtre)
      .populate("modele", "nom reference marque")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      nombre: variantes.length,
      variantes
    });
  } catch (erreur) {
    console.error("Erreur listerVariantes :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération des variantes."
    });
  }
};

exports.detailVariante = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    const variante = await VarianteMatelas.findById(id)
      .populate("modele", "nom reference marque categorie");

    if (!variante) {
      return res.status(404).json({
        message: "Variante introuvable."
      });
    }

    return res.status(200).json({ variante });
  } catch (erreur) {
    console.error("Erreur obtenirVariante :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération de la variante."
    });
  }
};

exports.modifierVariante = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    const champsAutorises = [
      "reference",
      "largeur",
      "longueur",
      "epaisseur",
      "nombrePlaces",
      "prix"
    ];

    const modifications = {};

    for (const champ of champsAutorises) {
      if (req.body[champ] !== undefined) {
        modifications[champ] = req.body[champ];
      }
    }

    if (Object.keys(modifications).length === 0) {
      return res.status(400).json({
        message: "Aucune modification valide n'a été fournie."
      });
    }

    const erreurValeurs = verifierValeursNumeriques(modifications);

    if (erreurValeurs) {
      return res.status(400).json({
        message: erreurValeurs,
      });
    }

    if (modifications.reference !== undefined) {
      if (typeof modifications.reference !== "string" || !modifications.reference.trim()) {
        return res.status(400).json({
          message: "La référence est obligatoire.",
        });
      }

      modifications.reference = modifications.reference
        .trim()
        .toUpperCase();
    }

    for (const champ of [
      "largeur",
      "longueur",
      "epaisseur",
      "nombrePlaces",
      "prix",
    ]) {
      if (modifications[champ] !== undefined) {
        modifications[champ] = Number(modifications[champ]);
      }
    }

    let varianteModifiee = null;
    let erreurMetier = null;
    let statutErreur = 404;

    await session.withTransaction(async () => {
      const variante = await VarianteMatelas.findById(id).session(session);

      if (!variante) {
        erreurMetier = "Variante introuvable.";
        return;
      }

      if (modifications.reference) {
        const referenceExistante = await VarianteMatelas.findOne({
          reference: modifications.reference,
          _id: { $ne: id },
        }).session(session);

        if (referenceExistante) {
          erreurMetier = "Cette référence est déjà utilisée.";
          return;
        }
      }

      const ancienPrix = variante.prix;
      Object.assign(variante, modifications);
      await variante.save({ session });

      if (modifications.prix !== undefined && ancienPrix !== variante.prix) {
        await HistoriquePrix.create(
          [
            {
              variante: variante._id,
              ancienPrix,
              nouveauPrix: variante.prix,
              modifiePar: req.utilisateur._id
            },
          ],
          { session }
        );
      }

      varianteModifiee = variante;
    });

    if (erreurMetier) {
        return res.status(statutErreur).json({
            message: erreurMetier,
        });
    }

    return res.status(200).json({
      message: "Variante modifiée avec succès.",
      variante: varianteModifiee
    });
  } catch (erreur) {
    if (erreur.code === 11000) {
      return res.status(409).json({
        message: "Cette référence de variante existe déjà."
      });
    }

    console.error("Erreur modifierVariante :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la modification de la variante."
    });
  } finally {
    await session.endSession();
  }
};

exports.archiverVariante = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    const variante = await VarianteMatelas.findById(id);

    if (!variante) {
      return res.status(404).json({
        message: "Variante introuvable."
      });
    }

    const stockExistant = await StockMagasin.findOne({
      variante: id,
      quantite: { $gt: 0 }
    });

    if (stockExistant) {
      return res.status(400).json({
        message:
          "Impossible d'archiver cette variante : du stock existe encore dans au moins un magasin."
      });
    }

    variante.actif = false;
    await variante.save();

    return res.status(200).json({
      message: "Variante archivée avec succès.",
      variante
    });
  } catch (erreur) {
    console.error("Erreur archiverVariante :", erreur);

    return res.status(500).json({
      message: "Erreur lors de l'archivage de la variante."
    });
  }
};

exports.reactiverVariante = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    const variante = await VarianteMatelas.findById(id);

    if (!variante) {
      return res.status(404).json({
        message: "Variante introuvable."
      });
    }

    const modele = await ModeleMatelas.findById(variante.modele);

    if (!modele || !modele.actif) {
      return res.status(400).json({
        message:
          "Impossible de réactiver cette variante : son modèle est archivé."
      });
    }

    variante.actif = true;
    await variante.save();

    return res.status(200).json({
      message: "Variante réactivée avec succès.",
      variante
    });
  } catch (erreur) {
    console.error("Erreur reactiverVariante :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la réactivation de la variante."
    });
  }
};

exports.listerHistoriquePrix = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    const variante = await VarianteMatelas.findById(id);

    if (!variante) {
      return res.status(404).json({
        message: "Variante introuvable."
      });
    }

    const historique = await HistoriquePrix.find({
      variante: id,
    })
      .populate("modifiePar", "nom prenom email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      nombre: historique.length,
      historique
    });
  } catch (erreur) {
    console.error("Erreur listerHistoriquePrix :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération de l'historique des prix."
    });
  }
};