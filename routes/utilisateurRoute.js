const express = require('express');
const router = express.Router();
const utilisateurController = require('../controllers/utllisateurController');
const auth = require('../middlewares/authMiddleware');
const admin = require('../middlewares/adminMiddleware');

router.use(auth);

router.get('/mon_profil', utilisateurController.monProfil);

router.use(admin);

router.get('/', utilisateurController.listeUtilisateurs);
router.get('/:id', utilisateurController.detailUtilisateur);
router.put('/:id', utilisateurController.modifierUtilisateur);
router.patch('/:id/activer', utilisateurController.activerVendeur);
router.patch('/:id/desactiver', utilisateurController.desactiverUtilisateur);

module.exports = router;