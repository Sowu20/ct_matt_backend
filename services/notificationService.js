const Utilisateur = require('../models/Utilisateurs');
const Notification = require('../models/Notification');

exports.notifierStockFaible = async ({
    magasinId,
    varianteId,
    stockAvant,
    stockApres,
    seuilAlerte,
    utilisateurId,
    mouvementId,
    session
}) => {
    if (stockAvant <= seuilAlerte || stockApres > seuilAlerte) {
        return;
    }

    const administrateurs = await Utilisateur.find({ role: "admin", statut: "actif" })
        .select("_id")
        .session(session || null);

    if (administrateurs.length === 0) {
        return;
    }

    const message = `Le stock d'une variante vient d'atteindre ${stockApres} unités` +
                    `Le seuil d'alerte est fixé à ${seuilAlerte}`;

    const notification = administrateurs.map((admin) => ({
        destinataire: admin._id,
        type: "stock_faible",
        titre: "Alerte de stock faible",
        message,
        magasin: magasinId,
        vendeur: utilisateurId,
        variante: varianteId,
        mouvement: mouvementId || null      
    }));

    await Notification.insertMany(notification, {
        session
    });
};