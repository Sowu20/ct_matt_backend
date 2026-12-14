jest.mock('../../models/Utilisateurs', () => {
  const Utilisateur = jest.fn(function (data) {
    Object.assign(this, data);
    this._id = 'vendeur-id';
    this.save = jest.fn().mockResolvedValue(this);
  });
  Utilisateur.findOne = jest.fn();
  Utilisateur.find = jest.fn();
  Utilisateur.findById = jest.fn();
  Utilisateur.countDocuments = jest.fn();
  Utilisateur.deleteOne = jest.fn().mockResolvedValue({});
  return Utilisateur;
});

jest.mock('../../models/Magasin', () => {
  const Magasin = jest.fn(function (data) {
    Object.assign(this, data);
    this._id = 'magasin-id';
    this.save = jest.fn().mockResolvedValue(this);
  });
  Magasin.findOne = jest.fn();
  Magasin.findById = jest.fn();
  Magasin.deleteOne = jest.fn().mockResolvedValue({});
  return Magasin;
});

jest.mock('../../models/Notification', () => ({
  insertMany: jest.fn().mockResolvedValue([]),
  create: jest.fn(),
  deleteMany: jest.fn().mockResolvedValue({})
}));

const Utilisateur = require('../../models/Utilisateurs');
const Magasin = require('../../models/Magasin');
const Notification = require('../../models/Notification');
const authController = require('../authController');
const utilisateurController = require('../utllisateurController');
const magasinController = require('../magasinController');

const creerReponse = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis()
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('inscription vendeur', () => {
  test('crée le magasin lié au vendeur et notifie les administrateurs actifs', async () => {
    Utilisateur.findOne.mockResolvedValue(null);
    Utilisateur.find.mockReturnValue({
      select: jest.fn().mockResolvedValue([{ _id: 'admin-id' }])
    });
    Magasin.findOne.mockResolvedValue(null);
    const req = {
      body: {
        nom: 'Dupont',
        prenom: 'Alice',
        email: 'alice@example.com',
        telephone: '0102030405',
        motDePasse: 'motdepasse',
        magasin: {
          nom: 'Boutique Alice',
          reference: ' boutique-01 ',
          adresse: '1 rue du Test',
          ville: 'Paris'
        }
      }
    };
    const res = creerReponse();

    await authController.inscription(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(Magasin).toHaveBeenCalledWith(expect.objectContaining({
      reference: 'BOUTIQUE-01',
      actif: true
    }));
    expect(Utilisateur).toHaveBeenCalledWith(expect.objectContaining({
      role: 'vendeur',
      statut: 'en_attente',
      magasin: 'magasin-id'
    }));
    expect(Notification.insertMany).toHaveBeenCalledWith([
      expect.objectContaining({
        destinataire: 'admin-id',
        type: 'inscription_vendeur',
        vendeur: 'vendeur-id',
        magasin: 'magasin-id'
      })
    ]);
  });

  test('refuse une inscription sans les informations du magasin', async () => {
    const res = creerReponse();

    await authController.inscription({ body: {} }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(Magasin).not.toHaveBeenCalled();
    expect(Utilisateur.find).not.toHaveBeenCalled();
  });
});

test('notifie le vendeur après activation de son compte', async () => {
  const vendeur = {
    _id: '507f1f77bcf86cd799439011',
    nom: 'Dupont',
    prenom: 'Alice',
    role: 'vendeur',
    statut: 'en_attente',
    magasin: '507f191e810c19729de860ea',
    save: jest.fn().mockResolvedValue(undefined)
  };
  Utilisateur.findById.mockResolvedValue(vendeur);
  Magasin.findOne.mockResolvedValue({ _id: vendeur.magasin });
  Notification.create.mockResolvedValue({ _id: 'notification-id' });
  const res = creerReponse();

  await utilisateurController.activerVendeur({
    params: { id: vendeur._id }
  }, res);

  expect(vendeur.statut).toBe('actif');
  expect(vendeur.save).toHaveBeenCalled();
  expect(Notification.create).toHaveBeenCalledWith(expect.objectContaining({
    destinataire: vendeur._id,
    type: 'activation_compte',
    vendeur: vendeur._id,
    magasin: vendeur.magasin
  }));
  expect(res.status).toHaveBeenCalledWith(200);
});

test('permet à un administrateur de désactiver un magasin sans réaffecter son vendeur', async () => {
  const magasin = {
    _id: '507f191e810c19729de860ea',
    actif: true,
    save: jest.fn().mockResolvedValue(undefined)
  };
  Magasin.findById.mockResolvedValue(magasin);
  const res = creerReponse();

  await magasinController.desactiverMagasin({
    params: { id: magasin._id }
  }, res);

  expect(magasin.actif).toBe(false);
  expect(magasin.save).toHaveBeenCalled();
  expect(Utilisateur.countDocuments).not.toHaveBeenCalled();
  expect(res.status).toHaveBeenCalledWith(200);
});
