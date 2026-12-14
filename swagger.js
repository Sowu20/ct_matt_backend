const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'CT Matt API',
    version: '1.0.0',
    description: 'Documentation de l’API de gestion des magasins, stocks, ventes et caisses.'
  },
  servers: [{ url: '/api', description: 'API locale' }],
  tags: [
    { name: 'Authentification' },
    { name: 'Utilisateurs' },
    { name: 'Magasins' },
    { name: 'Modèles' },
    { name: 'Variantes' },
    { name: 'Stocks' },
    { name: 'Mouvements de stock' },
    { name: 'Notifications' },
    { name: 'Ventes' },
    { name: 'Statistiques' },
    { name: 'Caisses' }
  ],
  paths: {},
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Jeton JWT obtenu via POST /api/auth/connexion.'
      }
    },
    schemas: {
      Message: {
        type: 'object',
        properties: { message: { type: 'string' } }
      },
      Inscription: {
        type: 'object',
        required: ['nom', 'prenom', 'email', 'telephone', 'motDePasse', 'magasin'],
        properties: {
          nom: { type: 'string' },
          prenom: { type: 'string' },
          email: { type: 'string', format: 'email' },
          telephone: { type: 'string' },
          motDePasse: { type: 'string', minLength: 8 },
          magasin: { $ref: '#/components/schemas/Magasin' }
        }
      },
      Connexion: {
        type: 'object',
        required: ['email', 'motDePasse'],
        properties: {
          email: { type: 'string', format: 'email' },
          motDePasse: { type: 'string' }
        }
      },
      Magasin: {
        type: 'object',
        required: ['nom', 'reference', 'adresse', 'ville'],
        properties: {
          nom: { type: 'string' },
          reference: { type: 'string' },
          adresse: { type: 'string' },
          ville: { type: 'string' },
          telephone: { type: 'string' }
        }
      },
      Modele: {
        type: 'object',
        required: ['nom', 'reference'],
        properties: {
          nom: { type: 'string' },
          reference: { type: 'string' },
          description: { type: 'string' },
          marque: { type: 'string' },
          categorie: { type: 'string' },
          image: { type: 'string' }
        }
      },
      Variante: {
        type: 'object',
        required: ['modele', 'reference', 'largeur', 'longueur', 'epaisseur', 'nombre_places', 'prix'],
        properties: {
          modele: { type: 'string', description: 'Identifiant MongoDB du modèle.' },
          reference: { type: 'string' },
          largeur: { type: 'number', minimum: 0, exclusiveMinimum: true },
          longueur: { type: 'number', minimum: 0, exclusiveMinimum: true },
          epaisseur: { type: 'number', minimum: 0, exclusiveMinimum: true },
          nombre_places: { type: 'integer', minimum: 1 },
          prix: { type: 'integer', minimum: 0 }
        }
      },
      EntreeStock: {
        type: 'object',
        required: ['variante', 'quantite'],
        properties: {
          variante: { type: 'string', description: 'Identifiant MongoDB de la variante.' },
          quantite: { type: 'integer', minimum: 1 },
          commentaire: { type: 'string' }
        }
      },
      CorrectionStock: {
        type: 'object',
        required: ['magasin', 'variante', 'quantiteReelle'],
        properties: {
          magasin: { type: 'string' },
          variante: { type: 'string' },
          quantiteReelle: { type: 'integer', minimum: 0 },
          commentaire: { type: 'string' }
        }
      },
      Vente: {
        type: 'object',
        required: ['modePaiement', 'lignes'],
        properties: {
          nomClient: { type: 'string', maxLength: 150 },
          telephoneClient: { type: 'string', maxLength: 30 },
          modePaiement: {
            type: 'string',
            enum: ['especes', 'mobile_money', 'carte_bancaire']
          },
          lignes: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['variante', 'quantite'],
              properties: {
                variante: { type: 'string' },
                quantite: { type: 'integer', minimum: 1 }
              }
            }
          }
        }
      },
      OuvertureCaisse: {
        type: 'object',
        required: ['fondInitial'],
        properties: { fondInitial: { type: 'integer', minimum: 0 } }
      },
      FermetureCaisse: {
        type: 'object',
        required: ['montantCompte'],
        properties: {
          montantCompte: { type: 'integer', minimum: 0 },
          observations: { type: 'string' }
        }
      },
      UtilisateurModifiable: {
        type: 'object',
        properties: {
          nom: { type: 'string' },
          prenom: { type: 'string' },
          email: { type: 'string', format: 'email' },
          telephone: { type: 'string' }
        }
      }
    },
    parameters: {
      page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
      limite: { name: 'limite', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
      dateDebut: { name: 'dateDebut', in: 'query', schema: { type: 'string', format: 'date' } },
      dateFin: { name: 'dateFin', in: 'query', schema: { type: 'string', format: 'date' } },
      recherche: { name: 'recherche', in: 'query', schema: { type: 'string' } },
      actif: { name: 'actif', in: 'query', schema: { type: 'boolean' } },
      magasin: { name: 'magasin', in: 'query', schema: { type: 'string' } },
      variante: { name: 'variante', in: 'query', schema: { type: 'string' } },
      modele: { name: 'modele', in: 'query', schema: { type: 'string' } },
      vendeur: { name: 'vendeur', in: 'query', schema: { type: 'string' } },
      modePaiement: {
        name: 'modePaiement',
        in: 'query',
        schema: { type: 'string', enum: ['especes', 'mobile_money', 'carte_bancaire'] }
      },
      reference: { name: 'reference', in: 'query', schema: { type: 'string' } },
      statutCaisse: {
        name: 'statut',
        in: 'query',
        schema: { type: 'string', enum: ['ouverte', 'fermee'] }
      }
    }
  }
};

for (const name of ['Magasin', 'Modele', 'Variante']) {
  openapi.components.schemas[`${name}Modification`] = {
    type: 'object',
    properties: openapi.components.schemas[name].properties
  };
}

const errorResponse = {
  description: 'Erreur de la requête.',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Message' } } }
};

function createOperation(method, path, summary, tag, options) {
  const settings = options || {};
  const parameters = [];

  for (const match of path.matchAll(/\{([^}]+)\}/g)) {
    parameters.push({
      name: match[1],
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: 'Identifiant MongoDB.'
    });
  }

  for (const parameter of settings.query || []) {
    parameters.push({ $ref: `#/components/parameters/${parameter}` });
  }

  const responses = {
    200: { description: 'Requête traitée avec succès.' },
    400: errorResponse,
    401: errorResponse,
    403: errorResponse,
    404: errorResponse,
    500: errorResponse
  };
  if (method === 'post') {
    responses[201] = { description: 'Ressource créée.' };
    responses[409] = errorResponse;
  }

  const operation = {
    tags: [tag],
    summary,
    security: settings.public ? [] : [{ bearerAuth: [] }],
    responses
  };
  if (settings.role) {
    operation.description = `Accès réservé à ${settings.role}.`;
  }
  if (parameters.length) {
    operation.parameters = parameters;
  }
  if (settings.body) {
    operation.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: `#/components/schemas/${settings.body}` }
        }
      }
    };
  }

  openapi.paths[path] = openapi.paths[path] || {};
  openapi.paths[path][method] = operation;
}

const endpoints = [
  ['post', '/auth/inscription', 'Inscrire un vendeur', 'Authentification', { public: true, body: 'Inscription' }],
  ['post', '/auth/connexion', 'Se connecter et obtenir un JWT', 'Authentification', { public: true, body: 'Connexion' }],
  ['get', '/auth/profil', 'Consulter son profil', 'Authentification'],

  ['get', '/utilisateur/mon_profil', 'Consulter son profil utilisateur', 'Utilisateurs'],
  ['get', '/utilisateur', 'Lister les utilisateurs', 'Utilisateurs', { role: 'un administrateur' }],
  ['get', '/utilisateur/{id}', 'Consulter un utilisateur', 'Utilisateurs', { role: 'un administrateur' }],
  ['put', '/utilisateur/{id}', 'Modifier un utilisateur', 'Utilisateurs', { role: 'un administrateur', body: 'UtilisateurModifiable' }],
  ['patch', '/utilisateur/{id}/activer', 'Activer un vendeur', 'Utilisateurs', { role: 'un administrateur' }],
  ['patch', '/utilisateur/{id}/desactiver', 'Désactiver un utilisateur', 'Utilisateurs', { role: 'un administrateur' }],

  ['post', '/magasin', 'Créer un magasin', 'Magasins', { role: 'un administrateur', body: 'Magasin' }],
  ['get', '/magasin', 'Lister les magasins', 'Magasins', { role: 'un administrateur', query: ['actif'] }],
  ['get', '/magasin/{id}', 'Consulter un magasin', 'Magasins', { role: 'un administrateur' }],
  ['put', '/magasin/{id}', 'Modifier un magasin', 'Magasins', { role: 'un administrateur', body: 'MagasinModification' }],
  ['patch', '/magasin/{id}/desactiver', 'Désactiver un magasin', 'Magasins', { role: 'un administrateur' }],
  ['patch', '/magasin/{id}/activer', 'Activer un magasin', 'Magasins', { role: 'un administrateur' }],

  ['post', '/modele', 'Créer un modèle de matelas', 'Modèles', { role: 'un administrateur', body: 'Modele' }],
  ['get', '/modele', 'Lister les modèles', 'Modèles', { role: 'un administrateur', query: ['actif', 'recherche'] }],
  ['get', '/modele/{id}', 'Consulter un modèle', 'Modèles', { role: 'un administrateur' }],
  ['put', '/modele/{id}', 'Modifier un modèle', 'Modèles', { role: 'un administrateur', body: 'ModeleModification' }],
  ['patch', '/modele/{id}/archiver', 'Archiver un modèle', 'Modèles', { role: 'un administrateur' }],
  ['patch', '/modele/{id}/activer', 'Réactiver un modèle', 'Modèles', { role: 'un administrateur' }],

  ['post', '/variante', 'Créer une variante', 'Variantes', { role: 'un administrateur', body: 'Variante' }],
  ['get', '/variante', 'Lister les variantes', 'Variantes', { role: 'un administrateur', query: ['actif', 'modele', 'recherche'] }],
  ['get', '/variante/{id}/historique_prix', 'Consulter l’historique des prix', 'Variantes', { role: 'un administrateur' }],
  ['get', '/variante/{id}', 'Consulter une variante', 'Variantes', { role: 'un administrateur' }],
  ['put', '/variante/{id}', 'Modifier une variante', 'Variantes', { role: 'un administrateur', body: 'VarianteModification' }],
  ['patch', '/variante/{id}/archiver', 'Archiver une variante', 'Variantes', { role: 'un administrateur' }],
  ['patch', '/variante/{id}/activer', 'Réactiver une variante', 'Variantes', { role: 'un administrateur' }],

  ['post', '/stock/entre', 'Enregistrer une entrée de stock', 'Stocks', { role: 'un vendeur avec magasin affecté', body: 'EntreeStock' }],
  ['get', '/stock/mon_magasin', 'Consulter le stock de son magasin', 'Stocks', { role: 'un vendeur avec magasin affecté' }],
  ['get', '/stock/admin', 'Lister les stocks', 'Stocks', { role: 'un administrateur', query: ['magasin', 'variante'] }],
  ['get', '/stock/admin/magasin/{magasinId}', 'Consulter le stock d’un magasin', 'Stocks', { role: 'un administrateur' }],
  ['patch', '/stock/correction', 'Corriger un stock', 'Stocks', { role: 'un administrateur', body: 'CorrectionStock' }],

  ['get', '/mouvement/mon_magasin', 'Lister les mouvements de son magasin', 'Mouvements de stock', { role: 'un vendeur avec magasin affecté', query: ['page', 'limite'] }],
  ['get', '/mouvement/admin', 'Lister tous les mouvements', 'Mouvements de stock', { role: 'un administrateur', query: ['magasin', 'page', 'limite'] }],
  ['get', '/mouvement/{id}', 'Consulter un mouvement', 'Mouvements de stock'],

  ['get', '/notification', 'Lister ses notifications', 'Notifications', { query: ['page', 'limite'] }],
  ['get', '/notification/non_lues/count', 'Compter les notifications non lues', 'Notifications'],
  ['patch', '/notification/lire_tout', 'Marquer toutes les notifications comme lues', 'Notifications'],
  ['patch', '/notification/{id}/lue', 'Marquer une notification comme lue', 'Notifications'],

  ['post', '/vente', 'Créer une vente', 'Ventes', { role: 'un vendeur avec magasin affecté', body: 'Vente' }],
  ['get', '/vente/mes_ventes', 'Lister ses ventes', 'Ventes', { role: 'un vendeur avec magasin affecté', query: ['dateDebut', 'dateFin', 'modePaiement', 'reference', 'page', 'limite'] }],
  ['get', '/vente/admin', 'Lister toutes les ventes', 'Ventes', { role: 'un administrateur', query: ['magasin', 'vendeur', 'dateDebut', 'dateFin', 'modePaiement', 'reference', 'page', 'limite'] }],
  ['get', '/vente/{id}', 'Consulter une vente', 'Ventes'],

  ['get', '/stats/mes_statistiques', 'Consulter ses statistiques', 'Statistiques', { role: 'un vendeur avec magasin affecté', query: ['dateDebut', 'dateFin'] }],
  ['get', '/stats/admin', 'Consulter les statistiques globales', 'Statistiques', { role: 'un administrateur', query: ['magasin', 'dateDebut', 'dateFin'] }],

  ['post', '/caisse/ouvrir', 'Ouvrir une caisse', 'Caisses', { role: 'un vendeur avec magasin affecté', body: 'OuvertureCaisse' }],
  ['get', '/caisse/ma_caisse', 'Consulter la caisse ouverte de son magasin', 'Caisses', { role: 'un vendeur avec magasin affecté' }],
  ['patch', '/caisse/fermer', 'Fermer la caisse', 'Caisses', { role: 'un vendeur avec magasin affecté', body: 'FermetureCaisse' }],
  ['get', '/caisse/mon_historique', 'Lister l’historique des caisses', 'Caisses', { role: 'un vendeur avec magasin affecté', query: ['page', 'limite'] }],
  ['get', '/caisse/admin', 'Lister les caisses', 'Caisses', { role: 'un administrateur', query: ['magasin', 'page', 'limite', 'statutCaisse'] }],
  ['get', '/caisse/{id}', 'Consulter une caisse', 'Caisses', { role: 'un administrateur ou un vendeur de ce magasin' }]
];

for (const [method, path, summary, tag, options] of endpoints) {
  createOperation(method, path, summary, tag, options);
}

module.exports = openapi;
