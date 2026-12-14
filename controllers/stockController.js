const mongoose = require('mongoose');

const StockMagasin = require('../models/StockMagasin');
const MouvementStock = require('../models/MouvementStock');
const Notification = require('../models/Notification');
const VarianteMatelas = require('../models/VarianteMatelas');
const ModeleMatelas = require('../models/ModeleMatelas');
const Magasin = require('../models/Magasin');
const Utilisateur = require('../models/Utilisateurs');
const { notifierStockFaible } = require('../services/notificationService');

const quantiteValide = (valeur) => {
  return (
    Number.isInteger(Number(valeur)) &&
    Number(valeur) > 0
  );
};

const obtenirStocksAvecDetails = (filtre) => {
  return StockMagasin.find(filtre)
    .populate("magasin", "nom reference ville")
    .populate({
      path: "variante",
      select:
        "reference largeur longueur epaisseur nombrePlaces prix actif modele",
      populate: {
        path: "modele",
        select: "nom reference marque categorie actif",
      },
    })
    .sort({ updatedAt: -1 });
};

exports.enregistrerEntreeStock = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { variante, quantite, commentaire } = req.body;

    if (!variante || !quantiteValide(quantite)) {
      return res.status(400).json({
        message:
          "Veuillez fournir une variante et une quantité entière supérieure à zéro."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(variante)) {
      return res.status(400).json({
        message: "Identifiant de variante invalide."
      });
    }

    if (commentaire !== undefined && typeof commentaire !== "string") {
      return res.status(400).json({
        message: "Le commentaire doit être un texte."
      });
    }

    if (commentaire && commentaire.length > 500) {
      return res.status(400).json({
        message: "Le commentaire ne doit pas dépasser 500 caractères."
      });
    }

    const magasinId = req.magasin._id;
    const utilisateurId = req.utilisateur._id;
    const quantiteEntree = Number(quantite);

    let resultat = null;

    await session.withTransaction(async () => {
      const varianteExistante = await VarianteMatelas.findById(
        variante
      ).session(session);

      if (!varianteExistante || !varianteExistante.actif) {
        throw new Error("VARIANTE_INDISPONIBLE");
      }

      const modele = await ModeleMatelas.findById(
        varianteExistante.modele
      ).session(session);

      if (!modele || !modele.actif) {
        throw new Error("MODELE_INDISPONIBLE");
      }

      let stock = await StockMagasin.findOne({
        magasin: magasinId,
        variante
      }).session(session);

      if (!stock) {
        stock = new StockMagasin({
          magasin: magasinId,
          variante,
          quantite: 0
        });

        await stock.save({ session });
      }

      const stockAvant = stock.quantite;
      stock.quantite += quantiteEntree;
      await stock.save({ session });
      const stockApres = stock.quantite;

      const [mouvement] = await MouvementStock.create(
        [
          {
            magasin: magasinId,
            variante,
            utilisateur: utilisateurId,
            type: "entree",
            motif: "approvisionnement",
            quantite: quantiteEntree,
            stockAvant,
            stockApres,
            commentaire: commentaire || ""
          },
        ],
        { session }
      );

      const administrateurs = await Utilisateur.find({
        role: "admin",
        statut: "actif"
      })
        .select("_id")
        .session(session);

      if (administrateurs.length > 0) {
        const notifications = administrateurs.map((admin) => ({
          destinataire: admin._id,
          type: "entree_stock",
          titre: "Nouvelle entrée en stock",
          message: `${quantiteEntree} unité(s) de ${modele.nom} (${varianteExistante.reference}) ont été réceptionnées dans le magasin ${req.magasin.nom}.`,
          magasin: magasinId,
          vendeur: utilisateurId,
          variante,
          mouvement: mouvement._id
        }));

        await Notification.insertMany(notifications, {
          session,
        });
      }

      resultat = {
        stock,
        mouvement,
        nombreNotifications: administrateurs.length
      };
    });

    return res.status(201).json({
      message: "Entrée en stock enregistrée avec succès.",
      stock: resultat.stock,
      mouvement: resultat.mouvement,
      nombreNotifications: resultat.nombreNotifications
    });
  } catch (erreur) {
    if (erreur.message === "VARIANTE_INDISPONIBLE") {
      return res.status(400).json({
        message: "Cette variante est introuvable ou archivée."
      });
    }

    if (erreur.message === "MODELE_INDISPONIBLE") {
      return res.status(400).json({
        message: "Le modèle associé à cette variante est archivé ou introuvable."
      });
    }

    console.error("Erreur enregistrerEntreeStock :", erreur);

    return res.status(500).json({
      message: "Erreur lors de l'enregistrement de l'entrée en stock."
    });
  } finally {
    await session.endSession();
  }
};

exports.obtenirMonStock = async (req, res) => {
  try {
    const stocks = await obtenirStocksAvecDetails({
      magasin: req.magasin._id
    });

    return res.status(200).json({
      magasin: req.magasin,
      nombre: stocks.length,
      stocks
    });
  } catch (erreur) {
    console.error("Erreur obtenirMonStock :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération du stock."
    });
  }
};

exports.listerTousLesStocks = async (req, res) => {
  try {
    const filtre = {};

    if (req.query.magasin) {
      if (!mongoose.Types.ObjectId.isValid(req.query.magasin)) {
        return res.status(400).json({
          message: "Identifiant du magasin invalide."
        });
      }

      filtre.magasin = req.query.magasin;
    }

    if (req.query.variante) {
      if (!mongoose.Types.ObjectId.isValid(req.query.variante)) {
        return res.status(400).json({
          message: "Identifiant de variante invalide."
        });
      }

      filtre.variante = req.query.variante;
    }

    const stocks = await obtenirStocksAvecDetails(filtre);

    return res.status(200).json({
      nombre: stocks.length,
      stocks
    });
  } catch (erreur) {
    console.error("Erreur listerTousLesStocks :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération des stocks."
    });
  }
};

exports.detailStockMagasin = async (req, res) => {
  try {
    const { magasinId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(magasinId)) {
      return res.status(400).json({
        message: "Identifiant du magasin invalide."
      });
    }

    const magasin = await Magasin.findById(magasinId);

    if (!magasin) {
      return res.status(404).json({
        message: "Magasin introuvable."
      });
    }

    const stocks = await obtenirStocksAvecDetails({
      magasin: magasinId
    });

    return res.status(200).json({
      magasin,
      nombre: stocks.length,
      stocks
    });
  } catch (erreur) {
    console.error("Erreur obtenirStockMagasin :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la récupération du stock du magasin."
    });
  }
};


exports.corrigerStock = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { magasin: magasinId, variante, quantiteReelle, commentaire } = req.body;

    // Validation des champs obligatoires
    if (
      !magasinId ||
      !variante ||
      quantiteReelle === undefined ||
      quantiteReelle === null ||
      quantiteReelle === "" ||
      !Number.isInteger(Number(quantiteReelle)) ||
      Number(quantiteReelle) < 0
    ) {
      return res.status(400).json({
        message:
          "Veuillez fournir un magasin, une variante et une quantité réelle entière supérieure ou égale à zéro."
      });
    }

    // Validation des identifiants
    if (!mongoose.Types.ObjectId.isValid(magasinId) || !mongoose.Types.ObjectId.isValid(variante)) {
      return res.status(400).json({
        message: "Identifiant du magasin ou de la variante invalide."
      });
    }

    if (typeof commentaire !== "string" || !commentaire.trim()) {
      return res.status(400).json({
        message: "Veuillez préciser le motif de la correction."
      });
    }

    if (commentaire.length > 500) {
      return res.status(400).json({
        message: "Le commentaire ne doit pas dépasser 500 caractères."
      });
    }

    let resultat = null;
    let erreurMetier = null;

    await session.withTransaction(async () => {
      const magasin = await Magasin.findById(magasinId).session(session);

      if (!magasin || !magasin.actif) {
        erreurMetier = "Magasin introuvable ou désactivé.";
        return;
      }

      const varianteExistante = await VarianteMatelas.findById(
        variante
      ).session(session);

      if (!varianteExistante) {
        erreurMetier = "Variante introuvable.";
        return;
      }

      // Récupérer le stock du magasin
      let stock = await StockMagasin.findOne({
        magasin: magasinId,
        variante,
      }).session(session);

      const stockAvant = stock ? stock.quantite : 0;
      const nouvelleQuantite = Number(quantiteReelle);

      // Vérifier si une correction est nécessaire
      if (stockAvant === nouvelleQuantite) {
        erreurMetier = "Aucune correction nécessaire : les quantités sont identiques.";
        return;
      }

     if (!stock) {
        stock = new StockMagasin({
          magasin: magasinId,
          variante,
          quantite: 0
        });
      }

      const difference = Math.abs(nouvelleQuantite - stockAvant);

      stock.quantite = nouvelleQuantite;
      await stock.save({ session });

      const [mouvement] = await MouvementStock.create(
        [
          {
            magasin: magasinId,
            variante,
            utilisateur: req.utilisateur._id,
            type: "correction",
            motif: "correction_inventaire",
            quantite: difference,
            stockAvant,
            stockApres: nouvelleQuantite,
            commentaire: commentaire.trim()
          },
        ],
        { session }
      );

      // Vérifier si le stock vient de franchir le seuil d'alerte
      await notifierStockFaible({
        magasinId,
        varianteId: variante,
        stockAvant,
        stockApres: nouvelleQuantite,
        seuilAlerte: stock.seuilAlerte,
        utilisateurId: req.utilisateur._id,
        mouvementId: mouvement._id,
        session
      });

      resultat = {
        stock,
        mouvement
      };
    });

    if (erreurMetier) {
      return res.status(400).json({
        message: erreurMetier,
      });
    }

    return res.status(200).json({
      message: "Correction du stock effectuée avec succès.",
      stock: resultat.stock,
      mouvement: resultat.mouvement
    });

  } catch (erreur) {
    console.error("Erreur corrigerStock :", erreur);

    return res.status(500).json({
      message: "Erreur lors de la correction du stock."
    });

  } finally {
    await session.endSession();
  }
};