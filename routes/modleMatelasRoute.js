const express = require('express');
const router = express.Router();
const modeleController = require('../controllers/modeleMatelasController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');

router.use(auth, admin);

router.post('/', modeleController.creerModele);
router.get('/', modeleController.listeModeles);
router.get('/:id', modeleController.detailModele);
router.put('/:id', modeleController.modifierModele);
router.patch('/:id/archiver', modeleController.archiverModele);
router.patch('/:id/activer', modeleController.reactiverModele);

module.exports = router;