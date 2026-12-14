const express = require('express');
const router = express.Router();
const magasinController = require('../controllers/magasinController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');

router.use(auth, admin);

router.post('/', magasinController.creerMagasin);
router.get('/', magasinController.listeMagasin);
router.get('/:id', magasinController.detailMagasin);
router.put('/:id', magasinController.modifierMagasin);
router.patch('/:id/desactiver', magasinController.desactiverMagasin);
router.patch('/:id/activer', magasinController.activerMagasin);

module.exports = router;