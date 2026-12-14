
require("dotenv").config();

const { networkInterfaces } = require("node:os");
const app = require("./app");
const connectDB = require("./config/db");

const PORT = Number(process.env.PORT || 3000);

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log("Serveur lancé avec succès !");
      console.log(`Local : http://localhost:${PORT}`);

      const addresses = Object.entries(networkInterfaces())
        .flatMap(([name, interfaces]) =>
          (interfaces || [])
            .filter(
              (address) =>
                !address.internal &&
                (address.family === "IPv4" || address.family === 4)
            )
            .map((address) => `Réseau (${name}) : http://${address.address}:${PORT}`)
        );

      if (addresses.length === 0) {
        console.log("Aucune adresse IPv4 de réseau local détectée.");
      } else {
        addresses.forEach((address) => console.log(address));
      }
    });

  } catch (error) {
    console.error("Impossible de démarrer le serveur :", error.message);
    process.exit(1);
  }
};

startServer();