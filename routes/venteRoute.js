const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');
const vendeur = require('../middlewares/vendeurMiddleware');
const magasin = require('../middlewares/magasinMiddleware');
const venteController = require('../controllers/venteController');

router.post('/', auth, vendeur, magasin, venteController.creerVente);
router.get('/mes_ventes', auth, vendeur, magasin, venteController.listerMesVentes);
router.get('/admin', auth, admin, venteController.listerToutesLesVentes);
router.get('/:id', auth, venteController.detailVente);

module.exports = router;