const express = require('express');
const router = express.Router();
const caisseController = require('../controllers/caisseController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');
const vendeur = require('../middlewares/vendeurMiddleware');
const magasin = require('../middlewares/magasinMiddleware');

router.use(auth);

router.post('/ouvrir', vendeur, magasin, caisseController.ouvrirCaisse);
router.get('/ma_caisse', vendeur, magasin, caisseController.obtenirCaisseOuverte);
router.patch('/fermer', vendeur, magasin, caisseController.fermerCaisse);
router.get('/mon_historique', vendeur, magasin, caisseController.listerCaisses);
router.get('/admin', admin, caisseController.listerCaisses);
router.get('/:id', caisseController.DetailsCaisse);

module.exports = router;