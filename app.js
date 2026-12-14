const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const authRoute = require('./routes/authRoute');
const utilisateurRoute = require('./routes/utilisateurRoute');
const magasinRoute = require('./routes/magasinRoute');
const modeleRoute = require('./routes/modleMatelasRoute');
const varianteRoute = require('./routes/varianteMatelasRoute');
const stockRoute = require('./routes/stockRoute');
const mouvementRoute = require('./routes/mouvementStockRoute');
const notificationRoute = require('./routes/notificationRoute');
const venteRoute = require('./routes/venteRoute');
const statistiqueRoute = require('./routes/statistiqueRoute');
const caisseRoute = require('./routes/caisseRoute');

app.use('/api/auth', authRoute);
app.use('/api/utilisateur', utilisateurRoute);
app.use('/api/magasin', magasinRoute);
app.use('/api/modele', modeleRoute);
app.use('/api/variante', varianteRoute);
app.use('/api/stock', stockRoute);
app.use('/api/mouvement', mouvementRoute);
app.use('/api/notification', notificationRoute);
app.use('/api/vente', venteRoute);
app.use('/api/stats', statistiqueRoute);
app.use('/api/caisse', caisseRoute);

module.exports = app;