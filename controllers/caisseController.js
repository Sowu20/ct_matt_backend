const mongoose = require('mongoose');

const Caisse = require('../models/Caisse');
const Vente = require('../models/Vente');

exports.ouvrirCaisse = async (req, res) => {
    try {
        const { fondInitial } = req.body;

        // Vérification du fond initial
        if (fondInitial === undefined || !Number.isInteger(fondInitial) || fondInitial < 0) {
            return res.status(400).json({
                message: "Le fond initial doit être un montant entier positif ou nul."
            });
        }

        const magasinId = req.magasin._id;
        const vendeurId = req.utilisateur._id;

        // Vérifier si une caisse est déjà ouverte
        const caisseExistante = await Caisse.findOne({
            magasin: magasinId,
            statut: "ouverte"
        });

        if (caisseExistante) {
            return res.status(409).json({
                message: "Une caisse est déjà ouverte dans ce magasin.",
                caisse: caisseExistante
            });
        }

        // Création de la caisse
        const caisse = await Caisse.create({
            magasin: magasinId,
            ouvertPar: vendeurId,
            fondInitial,
            dateOuverture: new Date(),
            statut: "ouverte"
        });

        return res.status(201).json({
            message: "La caisse a été ouverte avec succès.",
            caisse
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Une caisse est déjà ouverte dans ce magasin."
            });
        }

        console.error("Erreur ouverture caisse :", error);

        return res.status(500).json({
            message: "Erreur lors de l'ouverture de la caisse."
        });
    }
};


exports.obtenirCaisseOuverte = async (req, res) => {
    try {
        const caisse = await Caisse.findOne({ magasin: req.magasin._id, statut: "ouverte" })
            .populate("magasin", "nom reference ville")
            .populate("ouvertPar", "nom prenom");

        if (!caisse) {
            return res.status(404).json({
                message: "Aucune caisse n'est actuellement ouverte dans ce magasin."
            });
        }

        return res.status(200).json({
            message: "Caisse ouverte récupérée avec succès.",
            caisse
        });
    } catch (error) {
        console.error("Erreur consultation caisse :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération de la caisse."
        });
    }
};



exports.fermerCaisse = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { montantCompte, observations } = req.body;

    if (montantCompte === undefined || !Number.isSafeInteger(montantCompte) || montantCompte < 0) {
      return res.status(400).json({
        message:"Le montant compté doit être un nombre entier positif ou nul."
      });
    }

    if (observations !== undefined && typeof observations !== "string") {
      return res.status(400).json({
        message: "Les observations doivent être un texte."
      });
    }

    if (observations && observations.trim().length > 1000) {
      return res.status(400).json({
        message: "Les observations ne doivent pas dépasser 1000 caractères.",
      });
    }

    const magasinId = req.magasin._id;
    const utilisateurId = req.utilisateur._id;
    let caisseFermee = null;

    await session.withTransaction(async () => {
      const caisse = await Caisse.findOne({ magasin: magasinId, statut: "ouverte" })
        .session(session);

      if (!caisse) {
        throw new Error(
          "Aucune caisse ouverte dans ce magasin."
        );
      }

      const resultats = await Vente.aggregate([
        {
          $match: {
            caisse: caisse._id,
            statutPaiement: "paye"
          }
        },
        {
          $group: {
            _id: null,
            nombreVentes: {
              $sum: 1
            },
            totalEspeces: {
              $sum: {
                $cond: [
                  { $eq: ["$modePaiement", "especes"] },
                  "$montantTotal",
                  0
                ]
              }
            },
            totalMobileMoney: {
              $sum: {
                $cond: [
                  { $eq: ["$modePaiement", "mobile_money"] },
                  "$montantTotal",
                  0
                ]
              }
            },
            totalCarteBancaire: {
              $sum: {
                $cond: [
                  { $eq: ["$modePaiement", "carte_bancaire"] },
                  "$montantTotal",
                  0
                ]
              }
            }
          }
        },
      ]).session(session);

      const totaux = resultats[0] || {
        nombreVentes: 0,
        totalEspeces: 0,
        totalMobileMoney: 0,
        totalCarteBancaire: 0,
      };

      const montantAttendu = caisse.fondInitial + totaux.totalEspeces;
      const ecart = montantCompte - montantAttendu;

      caisse.nombreVentes = totaux.nombreVentes;
      caisse.totalEspecesEncaissees = totaux.totalEspeces;
      caisse.totalMobileMoney = totaux.totalMobileMoney;
      caisse.totalCarteBancaire = totaux.totalCarteBancaire;
      caisse.montantAttendu = montantAttendu;
      caisse.montantCompte = montantCompte;
      caisse.ecart = ecart;
      caisse.fermeePar = utilisateurId;
      caisse.dateFermeture = new Date();
      caisse.observations = observations?.trim() || "";
      caisse.statut = "fermee";

      await caisse.save({ session });

      caisseFermee = caisse;
    });

    return res.status(200).json({
      succes: true,
      message: "La caisse a été fermée avec succès.",
      caisse: caisseFermee,
      resultat: {
        fondInitial: caisseFermee.fondInitial,
        nombreVentes: caisseFermee.nombreVentes,
        totalEspecesEncaissees:caisseFermee.totalEspecesEncaissees,
        totalMobileMoney:caisseFermee.totalMobileMoney,
        totalCarteBancaire:caisseFermee.totalCarteBancaire,
        montantAttendu: caisseFermee.montantAttendu,
        montantCompte: caisseFermee.montantCompte,
        ecart: caisseFermee.ecart
      },
    });

  } catch (erreur) {
    console.error("Erreur fermerCaisse :", erreur);

    if (erreur.message === "Aucune caisse ouverte dans ce magasin.") {
      return res.status(404).json({
        succes: false,
        message: erreur.message
      });
    }

    return res.status(500).json({
      succes: false,
      message:"Une erreur est survenue lors de la fermeture de la caisse."
    });
  } finally {
    await session.endSession();
  }
};


exports.listerCaisses = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limite = Math.min(
            Math.max(parseInt(req.query.limite, 10) || 20, 1),
            100
        );

        const filtre = {};

        // Un vendeur ne consulte que les caisses de son magasin
        if (req.utilisateur.role === "vendeur") {
            filtre.magasin = req.magasin._id;
        } else if (req.query.magasin) {
            if (!mongoose.Types.ObjectId.isValid(req.query.magasin)) {
                return res.status(400).json({
                message: "Identifiant de magasin invalide."
            });
        }

        filtre.magasin = req.query.magasin;
        }

        // Filtrer selon le statut
        if (req.query.statut) {
        if (!["ouverte", "fermee"].includes(req.query.statut)) {
            return res.status(400).json({
                message: "Statut de caisse invalide.",
            });
        }

        filtre.statut = req.query.statut;
        }

        const [caisses, total] = await Promise.all([
            Caisse.find(filtre)
                .populate("magasin", "nom reference ville")
                .populate("ouvertPar", "nom prenom")
                .populate("fermeePar", "nom prenom")
                .sort({ dateOuverture: -1 })
                .skip((page - 1) * limite)
                .limit(limite),

            Caisse.countDocuments(filtre)
        ]);

        return res.status(200).json({
            message: "Historique des caisses récupéré avec succès.",
            total,
            page,
            limite,
            nombrePages: Math.ceil(total / limite),
            caisses
        });
    } catch (error) {
        console.error("Erreur liste caisses :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des caisses."
        });
    }
};


exports.DetailsCaisse = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de caisse invalide."
            });
        }

        const filtre = { _id: id };

        // Le vendeur est limité aux caisses de son magasin
        if (req.utilisateur.role === "vendeur") {
            filtre.magasin = req.utilisateur.magasin;
        }

        const caisse = await Caisse.findOne(filtre)
            .populate("magasin", "nom reference adresse ville")
            .populate("ouvertPar", "nom prenom email")
            .populate("fermeePar", "nom prenom email");

        if (!caisse) {
            return res.status(404).json({
                message: "Caisse introuvable.",
            });
        }

        // Récupérer les ventes associées à cette session
        const ventes = await Vente.find({ caisse: caisse._id })
            .populate("vendeur", "nom prenom")
            .sort({ dateVente: -1 });

        return res.status(200).json({
            message: "Détails de la caisse récupérés avec succès.",
            caisse,
            ventes
        });
    } catch (error) {
        console.error("Erreur détails caisse :", error);

        return res.status(500).json({
            message: "Erreur lors de la récupération des détails de la caisse."
        });
    }
};