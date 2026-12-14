const Notification = require('../../models/Notification');
const VarianteMatelas = require('../../models/VarianteMatelas');
const MouvementStock = require('../../models/MouvementStock');

describe('références des notifications', () => {
  test('utilise les noms de modèles Mongoose réels pour les relations peuplées', () => {
    expect(Notification.schema.path('variante').options.ref).toBe(VarianteMatelas.modelName);
    expect(Notification.schema.path('mouvement').options.ref).toBe(MouvementStock.modelName);
  });
});
