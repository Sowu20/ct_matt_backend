const express = require('express');
const router = express.Router();
const mouvementController = require('../controllers/mouvementStockController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');
const vendeur = require('../middlewares/vendeurMiddleware');
const magasin = require('../middlewares/magasinMiddleware');

router.get('/mon_magasin', auth, vendeur, magasin, mouvementController.listerMesMouvements);
router.get('/admin', auth, admin, mouvementController.listerTousLesMouvements);
router.get('/:id', auth, mouvementController.obtenirMouvement);

module.exports = router;