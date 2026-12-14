const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middlewares/authMiddleware');

router.post('/inscription', authController.inscription);
router.post('/connexion', authController.connexion);
router.get('/profil', auth, authController.profil);

module.exports = router;