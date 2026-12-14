const mongoose = require('mongoose');
const crypto = require('crypto');

const Vente = require('../models/Vente');
const LigneVente = require('../models/LigneVente');
const VarianteMatelas = require('../models/VarianteMatelas');
const StockMagasin = require('../models/StockMagasin');
const MouvementStock = require('../models/MouvementStock');
const Caisse = require('../models/Caisse');
const { notifierStockFaible } = require('../services/notificationService');


const construireFiltresVentes = (query, options = {}) => {
  const filtre = {};

  // Le vendeur est toujours limité à son propre magasin
  if (!options.admin) {
    filtre.magasin = options.magasinId;
  }

  // Filtrer par magasin (administrateur uniquement)
  if (options.admin && query.magasin) {
    if (!mongoose.Types.ObjectId.isValid(query.magasin)) {
      throw new Error("Identifiant du magasin invalide.");
    }

    filtre.magasin = query.magasin;
  }

  // Filtrer par vendeur (administrateur uniquement)
  if (options.admin && query.vendeur) {
    if (!mongoose.Types.ObjectId.isValid(query.vendeur)) {
      throw new Error("Identifiant du vendeur invalide.");
    }

    filtre.vendeur = query.vendeur;
  }

  // Filtrer par mode de paiement
  if (query.modePaiement) {
    const modesAutorises = [
      "especes",
      "mobile_money",
      "carte_bancaire",
    ];

    if (!modesAutorises.includes(query.modePaiement)) {
      throw new Error("Mode de paiement invalide.");
    }

    filtre.modePaiement = query.modePaiement;
  }

  // Filtrer par référence de vente
  if (query.reference) {
    filtre.reference = {
      $regex: query.reference.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i"
    };
  }

  // Filtrer par période
  if (query.dateDebut || query.dateFin) {
    filtre.dateVente = {};

    if (query.dateDebut) {
      const dateDebut = new Date(query.dateDebut);

      if (Number.isNaN(dateDebut.getTime())) {
        throw new Error("Date de début invalide.");
      }

      filtre.dateVente.$gte = dateDebut;
    }

    if (query.dateFin) {
      const dateFin = new Date(query.dateFin);

      if (Number.isNaN(dateFin.getTime())) {
        throw new Error("Date de fin invalide.");
      }

      // Inclure toute la journée indiquée
      dateFin.setHours(23, 59, 59, 999);
      filtre.dateVente.$lte = dateFin;
    }

    if (filtre.dateVente.$gte && filtre.dateVente.$lte && filtre.dateVente.$gte > filtre.dateVente.$lte) {
      throw new Error(
        "La date de début doit être antérieure à la date de fin."
      );
    }
  }

  return filtre;
};


const recupererVentesAvecPagination = async (filtre, query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limite = Math.min(
    Math.max(parseInt(query.limite, 10) || 20, 1),
    100
  );

  const skip = (page - 1) * limite;

  const [ventes, total] = await Promise.all([
    Vente.find(filtre)
      .populate("vendeur", "nom prenom email")
      .populate("magasin", "nom reference ville")
      .sort({ dateVente: -1, _id: -1 })
      .skip(skip)
      .limit(limite),

    Vente.countDocuments(filtre),
  ]);

  return {
    total,
    page,
    limite,
    nombrePages: Math.ceil(total / limite),
    ventes
  };
};


exports.creerVente = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      nomClient,
      telephoneClient,
      modePaiement,
      lignes
    } = req.body;

   if (!Array.isArray(lignes) || lignes.length === 0) {
      return res.status(400).json({
        message: "Une vente doit contenir au moins un matelas."
      });
    }

    const modesPaiementAutorises = [
      "especes",
      "mobile_money",
      "carte_bancaire",
    ];

    if (!modesPaiementAutorises.includes(modePaiement)) {
      return res.status(400).json({
        message: "Mode de paiement invalide.",
      });
    }

    if (nomClient !== undefined && typeof nomClient !== "string") {
      return res.status(400).json({
        message: "Le nom du client doit être un texte."
      });
    }

    if (
      telephoneClient !== undefined &&
      typeof telephoneClient !== "string"
    ) {
      return res.status(400).json({
        message: "Le téléphone du client doit être un texte."
      });
    }

    if (
      (nomClient && nomClient.trim().length > 150) ||
      (telephoneClient && telephoneClient.trim().length > 30)
    ) {
      return res.status(400).json({
        message: "Les informations du client sont trop longues."
      });
    }

    const variantesDejaAjoutees = new Set();

    for (const ligne of lignes) {
      if (
        !ligne.variante ||
        !mongoose.Types.ObjectId.isValid(ligne.variante) ||
        !Number.isInteger(Number(ligne.quantite)) ||
        Number(ligne.quantite) <= 0
      ) {
        return res.status(400).json({
          message:
            "Chaque ligne doit contenir une variante valide et une quantité entière supérieure à zéro."
        });
      }

      const varianteId = ligne.variante.toString();

      if (variantesDejaAjoutees.has(varianteId)) {
        return res.status(400).json({
          message:
            "Une même variante ne doit pas apparaître plusieurs fois dans une vente."
        });
      }

      variantesDejaAjoutees.add(varianteId);
    }

    const magasinId = req.magasin._id;
    const vendeurId = req.utilisateur._id;

    let resultat = null;

    await session.withTransaction(async () => {
      const caisse = await Caisse.findOne({
        magasin: magasinId,
        statut: "ouverte",
      }).session(session);

      if (!caisse) {
        throw new Error(
          "Aucune caisse n'est ouverte dans ce magasin. Veuillez ouvrir la caisse avant d'enregistrer une vente."
        );
      }

      const lignesPreparees = [];
      let montantTotal = 0;

      for (const ligne of lignes) {
        const variante = await VarianteMatelas.findById(
          ligne.variante
        )
          .populate("modele")
          .session(session);

        if (!variante || !variante.actif || !variante.modele || !variante.modele.actif) {
          throw new Error(
            "Une variante ou son modèle est introuvable ou désactivé."
          );
        }

        const quantite = Number(ligne.quantite);
        const sousTotal = variante.prix * quantite;

        if (!Number.isSafeInteger(sousTotal)) {
          throw new Error("Montant de vente invalide.");
        }

        montantTotal += sousTotal;

        if (!Number.isSafeInteger(montantTotal)) {
          throw new Error("Montant total de vente invalide.");
        }

        lignesPreparees.push({
          variante,
          quantite,
          sousTotal
        });
      }

      const reference =`VTE-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      const [vente] = await Vente.create(
        [
          {
            reference,
            vendeur: vendeurId,
            magasin: magasinId,
            caisse: caisse._id,
            nomClient: nomClient?.trim() || "Client de passage",
            telephoneClient: telephoneClient?.trim() || "",
            montantTotal,
            modePaiement,
            statutPaiement: "paye",
          },
        ],
        { session }
      );

      const lignesEnregistrees = [];

      for (const ligne of lignesPreparees) {
        const variante = ligne.variante;
        const quantite = ligne.quantite;

        const stockAvant = await StockMagasin.findOne({
          magasin: magasinId,
          variante: variante._id,
        }).session(session);

        if (!stockAvant || stockAvant.quantite < quantite) {
          throw new Error(
            `Stock insuffisant pour la variante ${variante.reference}.`
          );
        }

        const quantiteAvant = stockAvant.quantite;

        // Décrémentation conditionnelle du stock
        const stockApres = await StockMagasin.findOneAndUpdate(
          {
            _id: stockAvant._id,
            quantite: { $gte: quantite }
          },
          {
            $inc: { quantite: -quantite }
          },
          {
            new: true,
            session,
            runValidators: true
          }
        );

        if (!stockApres) {
          throw new Error(
            `Stock insuffisant pour la variante ${variante.reference}.`
          );
        }

        // Création du mouvement de stock
        const [mouvement] = await MouvementStock.create(
          [
            {
              magasin: magasinId,
              variante: variante._id,
              utilisateur: vendeurId,
              type: "sortie",
              motif: "vente",
              quantite,
              stockAvant: quantiteAvant,
              stockApres: stockApres.quantite,
              commentaire: `Vente ${vente.reference}`,
              vente: vente._id,
            },
          ],
          { session }
        );

        // Vérification du seuil d'alerte
        await notifierStockFaible({
          magasinId,
          varianteId: variante._id,
          stockAvant: quantiteAvant,
          stockApres: stockApres.quantite,
          seuilAlerte: stockApres.seuilAlerte,
          utilisateurId: vendeurId,
          mouvementId: mouvement._id,
          session,
        });

        // Préparation des lignes historiques
        lignesEnregistrees.push({
          vente: vente._id,
          variante: variante._id,
          referenceModele: variante.modele.reference,
          nomModele: variante.modele.nom,
          referenceVariante: variante.reference,
          largeur: variante.largeur,
          longueur: variante.longueur,
          epaisseur: variante.epaisseur,
          nombrePlaces: variante.nombrePlaces,
          prixUnitaire: variante.prix,
          quantite,
          sousTotal: ligne.sousTotal,
        });
      }

      const lignesCreees = await LigneVente.create(
        lignesEnregistrees,
        { session }
      );

      caisse.nombreVentes += 1;

      if (modePaiement === "especes") {
        caisse.totalEspecesEncaissees += montantTotal;
      }

      if (modePaiement === "mobile_money") {
        caisse.totalMobileMoney += montantTotal;
      }

      if (modePaiement === "carte_bancaire") {
        caisse.totalCarteBancaire += montantTotal;
      }

      // Le montant attendu comprend le fond initial
      // et les ventes encaissées en espèces.
      caisse.montantAttendu =
        caisse.fondInitial + caisse.totalEspecesEncaissees;

      await caisse.save({ session });

     resultat = {
        vente,
        lignes: lignesCreees,
        caisse: {
          id: caisse._id,
          nombreVentes: caisse.nombreVentes,
          totalEspecesEncaissees: caisse.totalEspecesEncaissees,
          totalMobileMoney: caisse.totalMobileMoney,
          totalCarteBancaire: caisse.totalCarteBancaire,
          montantAttendu: caisse.montantAttendu,
        }
      };

    });

    return res.status(201).json({
      succes: true,
      message: "Vente enregistrée avec succès.",
      vente: resultat.vente,
      lignes: resultat.lignes,
      caisse: resultat.caisse,
    });

  } catch (erreur) {
    console.error("Erreur creerVente :", erreur);

    if (erreur.code === 11000) {
      return res.status(409).json({
        succes: false,
        message:
          "Une référence de vente ou une opération existe déjà. Veuillez réessayer.",
      });
    }

    if (
      erreur.message.includes("Stock insuffisant") ||
      erreur.message.includes("introuvable ou désactivé") ||
      erreur.message.includes("Montant") ||
      erreur.message.includes("Aucune caisse n'est ouverte")
    ) {
      return res.status(400).json({
        succes: false,
        message: erreur.message
      });
    }

    return res.status(500).json({
      succes: false,
      message:
        "Une erreur est survenue lors de l'enregistrement de la vente.",
    });

  } finally {
    await session.endSession();
  }
};


exports.listerMesVentes = async (req, res) => {
  try {
    const filtre = construireFiltresVentes(req.query, {
      admin: false,
      magasinId: req.magasin._id
    });

    const resultat = await recupererVentesAvecPagination(filtre, req.query);

    return res.status(200).json({
      succes: true,
      message: "Liste des ventes de votre magasin.",
      ...resultat
    });
  } catch (erreur) {
    console.error("Erreur listerMesVentes :", erreur);

    return res.status(
      erreur.message.includes("invalide") ||
      erreur.message.includes("date de début")
        ? 400
        : 500
    ).json({
      succes: false,
      message: erreur.message || "Erreur lors de la récupération des ventes."
    });
  }
};


exports.listerToutesLesVentes = async (req, res) => {
  try {
    const filtre = construireFiltresVentes(req.query, {
      admin: true
    });

    const resultat = await recupererVentesAvecPagination(filtre, req.query);

    return res.status(200).json({
      succes: true,
      message: "Liste des ventes de tous les magasins.",
      ...resultat
    });
  } catch (erreur) {
    console.error("Erreur listerToutesLesVentes :", erreur);

    return res.status(
      erreur.message.includes("invalide") ||
      erreur.message.includes("date de début")
        ? 400
        : 500
    ).json({
      succes: false,
      message: erreur.message || "Erreur lors de la récupération des ventes."
    });
  }
};


exports.detailVente = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        succes: false,
        message: "Identifiant de vente invalide."
      });
    }

    // Construire le filtre selon le rôle de l'utilisateur
    const filtre = { _id: id };
    const magasinId = req.utilisateur.magasin?._id || req.utilisateur.magasin;

    if (!magasinId) {
        return res.status(403).json({
            succes: false,
            message: "Aucun magasin n'est associé à votre compte."
        });
    }

    filtre.magasin = magasinId;

    const vente = await Vente.findOne(filtre)
      .populate("vendeur", "nom prenom email telephone")
      .populate("magasin", "nom reference adresse ville telephone");

    if (!vente) {
      return res.status(404).json({
        succes: false,
        message: "Vente introuvable."
      });
    }

    // Récupérer les lignes de cette vente
    const lignes = await LigneVente.find({ vente: vente._id })
      .populate({
        path: "variante",
        select: "reference largeur longueur epaisseur nombrePlaces",
        populate: {
          path: "modele",
          select: "reference nom marque",
        }
      });

    return res.status(200).json({
      succes: true,
      vente,
      lignes
    });
  } catch (erreur) {
    console.error("Erreur obtenirVente :", erreur);

    return res.status(500).json({
      succes: false,
      message: "Erreur lors de la récupération des détails de la vente."
    });
  }
};