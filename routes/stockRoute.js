const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const auth = require('../middlewares/authMiddleware');
const admin =require('../middlewares/adminMiddleware');
const vendeur = require('../middlewares/vendeurMiddleware');
const magasin = require('../middlewares/magasinMiddleware');

router.post('/entre', auth, vendeur, magasin, stockController.enregistrerEntreeStock);
router.get('/mon_magasin', auth, vendeur, magasin, stockController.obtenirMonStock);
router.get('/admin', auth, admin, stockController.listerTousLesStocks);
router.get('/admin/magasin/:magasinId', auth, admin, stockController.detailStockMagasin);
router.patch('/correction', auth, admin, stockController.corrigerStock);

module.exports = router;