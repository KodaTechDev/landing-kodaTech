// API de Preview Koda. La usan la función de Vercel (api/preview.js) y el servidor de desarrollo (astro.config.mjs).
import express from 'express';
import { basicAuth } from './auth.js';
import { seedDemo } from './seed.js';
import * as svc from './services.js';
import { officialRate, withRate } from './rate.js';

let app;
let ready;

/** Una vez por instancia: migraciones pendientes y empresas de demo que falten. Si falla, se reintenta en la próxima petición. */
function prepare() {
  ready ||= seedDemo({ log: () => {} }).catch((err) => { ready = undefined; throw err; });
  return ready;
}

export function createPreviewApp() {
  if (app) return app;

  officialRate(); // trae la tasa del día al arrancar

  app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use('/api/preview', basicAuth());
  app.use('/api/preview', (_req, res, next) => prepare().then(() => next(), (err) => {
    console.error(err);
    res.status(503).json({ error: 'No pudimos conectar con la base de datos. Intenta de nuevo en un momento.' });
  }));
  app.use(express.json());

  // Envuelve cada handler: responde JSON y traduce los errores a mensajes legibles.
  const h = (fn) => async (req, res) => {
    try {
      const out = await fn(req, res);
      res.set('Cache-Control', 'no-store').json(out ?? { ok: true });
    } catch (err) {
      const status = err.status || 500;
      if (status === 500) console.error(err);
      res.status(status).json({ error: status === 500 ? 'Algo falló en el servidor.' : err.message });
    }
  };

  const api = express.Router();
  const cid = (req) => Number(req.params.id);

  api.get('/health', h(() => ({ ok: true, db: 'postgres' })));
  api.get('/catalog', h(() => svc.catalog()));
  api.get('/rate', h(async () => (await officialRate()) || { rate: null }));

  api.get('/companies', h(() => svc.listCompanies()));
  api.post('/companies', h(async (req) => {
    const r = await officialRate();
    return withRate(await svc.createCompany({ exchange_rate: r?.rate ?? 245.5, ...req.body }));
  }));
  api.get('/companies/:id', h(async (req) => withRate(await svc.getCompany(cid(req)))));
  api.patch('/companies/:id', h(async (req) => withRate(await svc.updateCompany(cid(req), req.body))));
  api.delete('/companies/:id', h((req) => svc.deleteCompany(cid(req))));

  api.post('/companies/:id/progress/reset', h((req) => svc.resetProgress(cid(req))));
  api.post('/companies/:id/progress/report', h((req) => svc.markReportViewed(cid(req))));

  api.get('/companies/:id/products', h((req) => svc.listProducts(cid(req))));
  api.post('/companies/:id/products', h((req) => svc.createProduct(cid(req), req.body)));
  api.post('/companies/:id/products/:pid/adjust', h((req) => svc.adjustStock(cid(req), Number(req.params.pid), Number(req.body.counted))));
  api.get('/companies/:id/products/:pid/moves', h((req) => svc.productMoves(cid(req), Number(req.params.pid))));

  api.get('/companies/:id/suppliers', h((req) => svc.listSuppliers(cid(req))));
  api.post('/companies/:id/suppliers', h((req) => svc.createSupplier(cid(req), req.body)));
  api.get('/companies/:id/purchases', h((req) => svc.listPurchases(cid(req))));
  api.post('/companies/:id/purchases', h((req) => svc.createPurchase(cid(req), req.body)));
  api.post('/companies/:id/purchases/:pid/receive', h((req) => svc.receivePurchase(cid(req), Number(req.params.pid))));

  api.get('/companies/:id/customers', h((req) => svc.listCustomers(cid(req))));
  api.post('/companies/:id/customers', h((req) => svc.saveCustomer(cid(req), req.body)));
  api.get('/companies/:id/customers/:cid', h((req) => svc.getCustomer(cid(req), Number(req.params.cid))));
  api.put('/companies/:id/customers/:cid', h((req) => svc.saveCustomer(cid(req), req.body, Number(req.params.cid))));
  api.post('/companies/:id/customers/:cid/payments', h((req) => svc.payCustomer(cid(req), Number(req.params.cid), req.body)));

  api.get('/companies/:id/sales', h((req) => svc.listSales(cid(req), req.query.kind || 'venta')));
  api.post('/companies/:id/sales', h((req) => svc.createSale(cid(req), req.body)));
  api.get('/companies/:id/sales/:sid', h((req) => svc.getSale(cid(req), Number(req.params.sid))));
  api.post('/companies/:id/sales/:sid/convert', h((req) => svc.convertQuote(cid(req), Number(req.params.sid), req.body)));
  api.post('/companies/:id/sales/:sid/return', h((req) => svc.returnSale(cid(req), Number(req.params.sid))));
  api.post('/companies/:id/sales/:sid/payments', h((req) => svc.registerPayment(cid(req), Number(req.params.sid), req.body)));
  api.get('/companies/:id/receivables', h((req) => svc.receivables(cid(req))));
  api.get('/companies/:id/credit-payments', h((req) => svc.creditPayments(cid(req))));

  api.get('/companies/:id/cash', h((req) => svc.cashStatus(cid(req))));
  api.post('/companies/:id/cash/open', h((req) => svc.openCash(cid(req), req.body.amount)));
  api.post('/companies/:id/cash/close', h((req) => svc.closeCash(cid(req), req.body.counted)));

  api.get('/companies/:id/branches', h((req) => svc.listBranches(cid(req))));
  api.post('/companies/:id/branches', h((req) => svc.createBranch(cid(req), req.body)));
  api.get('/companies/:id/users', h((req) => svc.listUsers(cid(req))));
  api.post('/companies/:id/users', h((req) => svc.createUser(cid(req), req.body)));
  api.get('/companies/:id/discovery', h((req) => svc.getDiscovery(cid(req))));
  api.put('/companies/:id/discovery', h((req) => svc.saveDiscovery(cid(req), req.body)));
  api.get('/companies/:id/report', h((req) => svc.report(cid(req))));

  api.use((_req, res) => res.status(404).json({ error: 'Esa ruta no existe.' }));
  app.use('/api/preview', api);
  return app;
}
