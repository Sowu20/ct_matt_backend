
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Utilisateur = require("../models/Utilisateurs");

const creerAdmin = async () => {
    try {
        await connectDB();

        const email = "admin@ctmatt.com";

        const adminExistant = await Utilisateur.findOne({ email });

        if (adminExistant) {
            console.log("Cet administrateur existe déjà.");
            return;
        }

        const administrateur = new Utilisateur({
            nom: "Sowu",
            prenom: "Kelly",
            email,
            telephone: "93150011",
            motDePasse: "Sowukelly20",
            role: "admin",
            statut: "actif",
            magasin: null
        });

        await administrateur.save();

        console.log("Administrateur créé avec succès !");
        console.log("Email :", administrateur.email);
        console.log("Rôle :", administrateur.role);

    } catch (error) {
        console.error("Erreur lors de la création :", error);
    } finally {
        await mongoose.disconnect();
    }
};

creerAdmin();