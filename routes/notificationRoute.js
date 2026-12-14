const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const auth = require('../middlewares/authMiddleware');

router.use(auth);

router.get('/', notificationController.listerMesNotifications);
router.get('/non_lues/count', notificationController.compterNotificationsNonLues);
router.patch('/lire_tout', notificationController.marquerToutesCommeLues);
router.patch('/:id/lue', notificationController.marquerNotificationCommeLue);

module.exports = router;