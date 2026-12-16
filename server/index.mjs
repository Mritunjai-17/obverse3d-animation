import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const DEFAULT_DB = {
  stock: {},
  orders: [],
  users: {},
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return { ...DEFAULT_DB };
  }
}

function writeDb(db) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (!req.url) return sendJson(res, 404, { error: 'Not found' });
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'obverse-api',
        integrations: {
          openaiVision: Boolean(process.env.OPENAI_API_KEY),
          replicateTryOn: Boolean(process.env.REPLICATE_API_TOKEN),
          stripePayments: Boolean(process.env.STRIPE_SECRET_KEY),
        },
      });
    }

    if (req.method === 'GET' && pathname === '/api/stock') {
      const db = readDb();
      return sendJson(res, 200, { stock: db.stock || {} });
    }

    if (req.method === 'POST' && pathname === '/api/stock/seed') {
      const body = await readBody(req);
      const db = readDb();
      if (body.stock && Object.keys(db.stock || {}).length === 0) {
        db.stock = body.stock;
        writeDb(db);
      }
      return sendJson(res, 200, { stock: db.stock });
    }

    if (req.method === 'POST' && pathname === '/api/auth/session') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { error: 'Valid email is required' });
      }
      const db = readDb();
      const existing = db.users[email];
      const user = {
        id: existing?.id || `USR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        email,
        name: String(body.name || existing?.name || email.split('@')[0]),
        preferredSize: String(body.preferredSize || existing?.preferredSize || 'M'),
        address: String(body.address ?? existing?.address ?? ''),
        city: String(body.city ?? existing?.city ?? ''),
        postal: String(body.postal ?? existing?.postal ?? ''),
        signedInAt: new Date().toISOString(),
      };
      db.users[email] = user;
      writeDb(db);
      return sendJson(res, 200, {
        user,
        token: crypto.createHash('sha256').update(`${email}:${user.id}`).digest('hex'),
      });
    }

    if (req.method === 'POST' && pathname === '/api/orders') {
      const body = await readBody(req);
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) {
        return sendJson(res, 400, { error: 'Order must contain at least one item' });
      }
      const db = readDb();
      db.stock = db.stock || {};
      for (const entry of items) {
        const itemId = entry?.item?.id;
        const size = entry?.size || 'M';
        const qty = Number(entry?.qty || 1);
        if (itemId && db.stock[itemId] && typeof db.stock[itemId][size] === 'number') {
          db.stock[itemId][size] = Math.max(0, db.stock[itemId][size] - qty);
        }
      }
      const order = {
        id: `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        ...body,
      };
      db.orders = [order, ...(db.orders || [])].slice(0, 50);
      writeDb(db);
      return sendJson(res, 201, { order, stock: db.stock });
    }

    if (req.method === 'POST' && pathname === '/api/tryon') {
      const body = await readBody(req);
      if (process.env.REPLICATE_API_TOKEN && body.photoDataUrl && body.garmentUrl) {
        return sendJson(res, 200, {
          mode: 'cloud-ready',
          message: 'Replicate token detected; wire prediction webhook URL to stream synthesis.',
        });
      }
      return sendJson(res, 200, {
        mode: 'client-composite',
        message: 'Using instant client-side garment fit overlay. Add REPLICATE_API_TOKEN in server env for diffusion try-on.',
      });
    }

    return sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`OBVERSE API running on http://localhost:${PORT}`);
});
