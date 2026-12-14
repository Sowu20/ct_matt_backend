const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');
const vendeur = require('../middlewares/vendeurMiddleware');
const magasin = require('../middlewares/magasinMiddleware');
const statistiqueController = require("../controllers/statistiqueController");

router.get('/mes_statistiques', auth, vendeur, magasin, statistiqueController.obtenirMesStatistiques);
router.get('/admin', auth, admin, statistiqueController.obtenirStatistiquesAdmin);

module.exports = router;