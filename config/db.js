const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async() => {
    try {
        await mongoose.connect(env.mongoUri);
        console.log('Base de donnée connecté avec succès');
    } catch (error) {
        console.error('Erreur de connexion', error);
        throw error;
    }
};

module.exports = connectDB;