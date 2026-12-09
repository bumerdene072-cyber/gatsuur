import { createServer } from 'node:http';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { mkdirSync, createReadStream, statSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { items, byId } from './public/catalogGenerator1000.js';
import { clearance, distanceSquared, hangsNearBranch, opensAt, seedOrnaments } from './public/tree-model.js';

const root = fileURLToPath(new URL('public/', import.meta.url));
const database = resolve(process.env.WISH_DATABASE || 'data/wishes.sqlite');
mkdirSync(dirname(database), { recursive: true });
const db = new DatabaseSync(database);
db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS wishes (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, item TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL,
    message TEXT NOT NULL, audio BLOB, mime TEXT, created INTEGER NOT NULL, owner TEXT NOT NULL, request TEXT NOT NULL,
    UNIQUE(owner, request)
  );
  CREATE INDEX IF NOT EXISTS wish_place ON wishes(x, y, z);
  CREATE INDEX IF NOT EXISTS wish_owner_time ON wishes(owner, created);
  CREATE TABLE IF NOT EXISTS wallets (id TEXT PRIMARY KEY, balance INTEGER NOT NULL, mystery TEXT);
`);
const seeded = seedOrnaments(items);
const seedById = new Map(seeded.map(wish => [wish.id, wish]));
const seedMessages = ['Гэр бүл минь инээд хөөрөөр дүүрэн байгаасай.', 'Энэ жил зориг гаргаж, мөрөөдлөө эхлүүлнэ.', 'Найзуудтайгаа уулзах цаг улам олон байгаасай.', 'Холын замд гараад, шинэ газар үзэхийг хүсэж байна.', 'Хийх дуртай зүйлдээ илүү их цаг гаргана.'];
const mimeTypes = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png'};
const secureCookie = process.env.SECURE_COOKIE === '1' ? '; Secure' : '';
const audioTypes = new Set(['audio/webm','audio/ogg','audio/mp4']);
const toWish = row => ({id:row.id, name:row.name, item:row.item, point:[row.x,row.y,row.z]});
const queries = {
  count: db.prepare('SELECT count(*) AS count FROM wishes'),
  wishes: db.prepare('SELECT id,name,item,x,y,z FROM wishes ORDER BY created,id'),
  detail: db.prepare('SELECT * FROM wishes WHERE id = ?'),
  nearby: db.prepare('SELECT x,y,z FROM wishes WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND z BETWEEN ? AND ?'),
  recent: db.prepare('SELECT count(*) AS count FROM wishes WHERE owner = ? AND created > ?'),
  duplicate: db.prepare('SELECT * FROM wishes WHERE owner = ? AND request = ?'),
  insert: db.prepare('INSERT INTO wishes VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'),
  wallet: db.prepare('SELECT balance,mystery FROM wallets WHERE id = ?'),
  saveWallet: db.prepare('INSERT INTO wallets VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET balance=excluded.balance,mystery=excluded.mystery')
};

function json(res, data, status = 200) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
function error(status, message) {
  return Object.assign(new Error(message), {status});
}
function wallet(id) {
  return queries.wallet.get(id) || {balance: 3000, mystery: null};
}
function session(req, res) {
  const previous = /(?:^|;\s*)wish_session=([a-f0-9]{48})(?:$|;)/.exec(req.headers.cookie || '');
  if (previous) return previous[1];
  const id = randomBytes(24).toString('hex');
  res.setHeader('Set-Cookie', 'wish_session=' + id + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000' + secureCookie);
  return id;
}
async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 900_000) throw error(413, 'Бичлэгийн хэмжээ хэтэрсэн байна.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks)); }
  catch { throw error(400, 'Мэдээллийг унших боломжгүй байна.'); }
}
function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (exception) {
    db.exec('ROLLBACK');
    throw exception;
  }
}
function hang(input, owner) {
  const { item, point, request } = input;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  const choice = byId.get(item);
  if (!choice || !name || name.length > 40 || /[\r\n]/.test(name) || message.length > 500 ||
      typeof request !== 'string' || !/^[a-f0-9-]{36}$/.test(request) ||
      !Array.isArray(point) || point.length !== 3 || !point.every(Number.isFinite) || !hangsNearBranch(point)) {
    throw error(400, 'Нэр, тоглоом болон мөчрийн байрлалаа шалгана уу.');
  }
  const mime = input.mime;
  const encoded = input.audio;
  if (encoded && (typeof encoded !== 'string' || !audioTypes.has(mime) ||
      encoded.length > 800_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))) {
    throw error(400, 'Шивнээг хүлээж авах боломжгүй байна.');
  }
  const audio = encoded ? Buffer.from(encoded, 'base64') : null;
  if (!message && !audio?.length) throw error(400, 'Хүслээ бичих эсвэл шивнээрэй.');
  return transaction(() => {
    const existing = queries.duplicate.get(owner, request);
    if (existing) return {wish: toWish(existing), wallet: wallet(owner)};
    if (queries.recent.get(owner, Date.now() - 60_000).count >= 5) throw error(429, 'Түр хүлээгээд дахин оролдоорой.');
    if (queries.count.get().count >= 8000) throw error(409, 'Энэ гацуурын багтаамж дүүрсэн байна.');
    const bounds = point.flatMap(value => [value - clearance, value + clearance]);
    const taken = seeded.some(wish => distanceSquared(wish.point, point) < clearance ** 2) ||
      queries.nearby.all(...bounds).some(wish => distanceSquared([wish.x,wish.y,wish.z], point) < clearance ** 2);
    if (taken) throw error(409, 'Энэ мөчирт тоглоом байна. Ойролцоо өөр цэг сонгоорой.');
    const funds = wallet(owner);
    const fromBox = funds.mystery === item;
    const price = fromBox ? 0 : choice.price;
    if (funds.balance < price) throw error(402, 'Туршилтын үлдэгдэл хүрэлцэхгүй байна.');
    const id = randomUUID();
    queries.insert.run(id, name, item, ...point, message, audio, audio ? mime : null, Date.now(), owner, request);
    queries.saveWallet.run(owner, funds.balance - price, fromBox ? null : funds.mystery);
    return {wish: {id, name, item, point}, wallet: wallet(owner)};
  });
}
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  if (!origin) return true;
  return new URL(origin).host === (process.env.PUBLIC_HOST || req.headers.host);
}
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'");
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (req.method === 'GET' && path === '/api/tree') {
      const owner = session(req, res);
      return json(res, {wishes:[...seeded, ...queries.wishes.all().map(toWish)], wallet:wallet(owner), opensAt, now:Date.now()});
    }
    if (req.method === 'POST' && path.startsWith('/api/')) {
      if (!sameOrigin(req) || !req.headers['content-type']?.startsWith('application/json')) throw error(403, 'Хүсэлт зөвшөөрөгдөөгүй.');
      const owner = session(req,res);
      if (path === '/api/wishes') return json(res, hang(await body(req), owner), 201);
      if (path === '/api/wallet/demo') {
        return json(res, transaction(() => {
          const funds = wallet(owner);
          queries.saveWallet.run(owner, Math.min(15000, funds.balance + 5000), funds.mystery);
          return wallet(owner);
        }));
      }
      if (path === '/api/wallet/mystery') {
        return json(res, transaction(() => {
          const funds = wallet(owner);
          if (funds.mystery) throw error(409, 'Өмнөх нууц тоглоомоо эхлээд өлгөөрэй.');
          if (funds.balance < 1000) throw error(402, 'Туршилтын үлдэгдэл хүрэлцэхгүй байна.');
          const prizes = items.filter(item => item.signature && item.price > 0);
          const item = prizes[randomInt(prizes.length)];
          queries.saveWallet.run(owner, funds.balance - 1000, item.id);
          return wallet(owner);
        }));
      }
    }
    const match = /^\/api\/wishes\/([a-z0-9-]{1,40})(\/audio)?$/.exec(path);
    if (req.method === 'GET' && match) {
      const [,id,wantsAudio] = match;
      const seed = seedById.get(id);
      const wish = seed || queries.detail.get(id);
      if (!wish) throw error(404, 'Хүсэл олдсонгүй.');
      const locked = Date.now() < opensAt;
      if (wantsAudio) {
        if (locked || !wish.audio) throw error(404,'Бичлэг одоогоор нээгдээгүй.');
        res.writeHead(200, {'Content-Type':wish.mime,'Content-Length':wish.audio.length,'Cache-Control':'no-store'});
        return res.end(wish.audio);
      }
      return json(res, {...(seed || toWish(wish)), locked, ...(locked ? {} : {
        message: seed ? seedMessages[Number(id.slice(1)) % seedMessages.length] : wish.message,
        audio: wish.audio ? '/api/wishes/' + id + '/audio' : null
      })});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw error(405,'Хүсэлтийн төрөл тохирохгүй байна.');
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    const mime = mimeTypes[extname(file)];
    if (!file.startsWith(root) || !mime) throw error(404,'Хуудас олдсонгүй.');
    const stat = statSync(file, {throwIfNoEntry:false});
    if (!stat?.isFile()) throw error(404,'Хуудас олдсонгүй.');
    res.writeHead(200, {'Content-Type':mime,'Content-Length':stat.size,'Cache-Control':/^\/(vendor|models)\//.test(path)?'public, max-age=604800':'no-cache'});
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch (exception) {
    if (!exception.status) console.error(exception);
    if (!res.headersSent && !res.destroyed) json(res, {error:exception.status ? exception.message : 'Алдаа гарлаа. Дахин оролдоорой.'}, exception.status || 500);
  }
});
server.requestTimeout = 15_000;
server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
