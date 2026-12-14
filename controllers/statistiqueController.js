const mongoose = require('mongoose');

const Vente = require('../models/Vente');
const LigneVente = require('../models/LigneVente');


const construireFiltreStatistiques = (query, options = {}) => {
  const filtre = {};

    if (!options.admin) {
        filtre.magasin = options.magasinId;
    }

    if (options.admin && query.magasin) {
        if (!mongoose.Types.ObjectId.isValid(query.magasin)) {
            throw new Error("Identifiant du magasin invalide.");
            }

            filtre.magasin = new mongoose.Types.ObjectId(query.magasin);
    }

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

const calculerStatistiquesVentes = async (filtre) => {
  // Préparer les filtres à appliquer aux ventes liées aux lignes
  const filtreVentesLiees = {};

  if (filtre.magasin) {
    filtreVentesLiees["venteInfo.magasin"] = filtre.magasin;
  }

  if (filtre.dateVente) {
    filtreVentesLiees["venteInfo.dateVente"] = filtre.dateVente;
  }

  const [
    resume,
    evolutionJournaliere,
    paiements,
    meilleuresVariantes,
    quantiteTotale,
  ] = await Promise.all([

    // Résumé général
    Vente.aggregate([
      { $match: filtre },
      {
        $group: {
          _id: null,
          chiffreAffaires: { $sum: "$montantTotal" },
          nombreVentes: { $sum: 1 },
          panierMoyen: { $avg: "$montantTotal" },
        },
      },
    ]),

    // Chiffre d'affaires par jour
    Vente.aggregate([
      { $match: filtre },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$dateVente",
              timezone: "Africa/Lome",
            },
          },
          chiffreAffaires: { $sum: "$montantTotal" },
          nombreVentes: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // Répartition par mode de paiement
    Vente.aggregate([
      { $match: filtre },
      {
        $group: {
          _id: "$modePaiement",
          chiffreAffaires: { $sum: "$montantTotal" },
          nombreVentes: { $sum: 1 },
        },
      },
      { $sort: { chiffreAffaires: -1 } },
    ]),

    // Dix variantes les plus vendues
    LigneVente.aggregate([
      {
        $lookup: {
          from: Vente.collection.name,
          localField: "vente",
          foreignField: "_id",
          as: "venteInfo",
        },
      },
      { $unwind: "$venteInfo" },
      { $match: filtreVentesLiees },
      {
        $group: {
          _id: {
            referenceVariante: "$referenceVariante",
            referenceModele: "$referenceModele",
            nomModele: "$nomModele",
            largeur: "$largeur",
            longueur: "$longueur",
            epaisseur: "$epaisseur",
            nombrePlaces: "$nombrePlaces",
          },
          quantiteVendue: { $sum: "$quantite" },
          chiffreAffaires: { $sum: "$sousTotal" },
        },
      },
      { $sort: { quantiteVendue: -1 } },
      { $limit: 10 },
    ]),

    // Quantité totale exacte de matelas vendus
    LigneVente.aggregate([
      {
        $lookup: {
          from: Vente.collection.name,
          localField: "vente",
          foreignField: "_id",
          as: "venteInfo",
        },
      },
      { $unwind: "$venteInfo" },
      { $match: filtreVentesLiees },
      {
        $group: {
          _id: null,
          quantiteTotaleVendue: { $sum: "$quantite" },
        },
      },
    ]),
  ]);

  const donneesResume = resume[0] || {
    chiffreAffaires: 0,
    nombreVentes: 0,
    panierMoyen: 0,
  };

  return {
    resume: {
      chiffreAffaires: donneesResume.chiffreAffaires,
      nombreVentes: donneesResume.nombreVentes,
      panierMoyen: Math.round(donneesResume.panierMoyen || 0),
    },
    quantiteTotaleVendue:
      quantiteTotale[0]?.quantiteTotaleVendue || 0,
    evolutionJournaliere,
    paiements,
    meilleuresVariantes,
  };
};


exports.obtenirMesStatistiques = async (req, res) => {
  try {
    const filtre = construireFiltreStatistiques(req.query, {
      admin: false,
      magasinId: req.magasin._id
    });

    const statistiques = await calculerStatistiquesVentes(filtre);

    return res.status(200).json({
      succes: true,
      message: "Statistiques de votre magasin récupérées avec succès.",
      statistiques
    });
  } catch (erreur) {
    console.error("Erreur obtenirMesStatistiques :", erreur);

    return res.status(
      erreur.message.includes("invalide") ||
      erreur.message.includes("antérieure")
        ? 400
        : 500
    ).json({
      succes: false,
      message: erreur.message || "Erreur lors du calcul des statistiques."
    });
  }
};


exports.obtenirStatistiquesAdmin = async (req, res) => {
  try {
    const filtre = construireFiltreStatistiques(req.query, {
      admin: true,
    });

    const [
      statistiques,
      performancesMagasins,
      performancesVendeurs,
    ] = await Promise.all([

      // Statistiques générales
      calculerStatistiquesVentes(filtre),

      // Performances des magasins
      Vente.aggregate([
        { $match: filtre },
        {
          $group: {
            _id: "$magasin",
            chiffreAffaires: { $sum: "$montantTotal" },
            nombreVentes: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "magasins",
            localField: "_id",
            foreignField: "_id",
            as: "magasin",
          },
        },
        { $unwind: "$magasin" },
        {
          $project: {
            _id: 1,
            nom: "$magasin.nom",
            reference: "$magasin.reference",
            ville: "$magasin.ville",
            chiffreAffaires: 1,
            nombreVentes: 1,
          },
        },
        { $sort: { chiffreAffaires: -1 } },
      ]),

      // Performances des vendeurs
      Vente.aggregate([
        { $match: filtre },
        {
          $group: {
            _id: "$vendeur",
            chiffreAffaires: { $sum: "$montantTotal" },
            nombreVentes: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "utilisateurs",
            localField: "_id",
            foreignField: "_id",
            as: "vendeur",
          },
        },
        { $unwind: "$vendeur" },
        {
          $project: {
            _id: 1,
            nom: "$vendeur.nom",
            prenom: "$vendeur.prenom",
            email: "$vendeur.email",
            chiffreAffaires: 1,
            nombreVentes: 1,
          },
        },
        { $sort: { chiffreAffaires: -1 } },
      ]),
    ]);

    return res.status(200).json({
      succes: true,
      message: "Statistiques globales récupérées avec succès.",
      statistiques,
      performancesMagasins,
      performancesVendeurs,
    });

  } catch (erreur) {
    console.error("Erreur obtenirStatistiquesAdmin :", erreur);

    return res.status(
      erreur.message.includes("invalide") ||
      erreur.message.includes("antérieure")
        ? 400
        : 500
    ).json({
      succes: false,
      message: erreur.message || "Erreur lors du calcul des statistiques.",
    });
  }
};