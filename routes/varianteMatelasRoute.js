const express = require('express');
const router = express.Router();
const varianteController = require('../controllers/varianteMatelasController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');

router.use(auth, admin);

router.post('/', varianteController.creerVariante);
router.get('/', varianteController.listerVariantes);
router.get('/:id/historique_prix', varianteController.listerHistoriquePrix);
router.get('/:id', varianteController.detailVariante);
router.put('/:id', varianteController.modifierVariante);
router.patch('/:id/archiver', varianteController.archiverVariante);
router.patch('/:id/activer', varianteController.reactiverVariante);

module.exports = router;