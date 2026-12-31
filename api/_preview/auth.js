import { timingSafeEqual } from 'node:crypto';

const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Protege la API de Preview Koda con usuario y contraseña (HTTP Basic) cuando PREVIEW_PASSWORD está definida.
 * El navegador pide la clave una vez y la recuerda. Sin esa variable no pide nada.
 */
export function basicAuth({ user = process.env.PREVIEW_USER || 'koda', password = process.env.PREVIEW_PASSWORD } = {}) {
  if (!password) return (_req, _res, next) => next();
  return (req, res, next) => {
    if (req.path === '/health') return next();
    const [scheme, encoded] = (req.headers.authorization || '').split(' ');
    if (scheme === 'Basic' && encoded) {
      const decoded = Buffer.from(encoded, 'base64').toString();
      const i = decoded.indexOf(':');
      if (i > 0 && same(decoded.slice(0, i), user) && same(decoded.slice(i + 1), password)) return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="Preview Koda", charset="UTF-8"');
    res.status(401).json({ error: 'Escribe el usuario y la contraseña de Preview Koda.' });
  };
}
