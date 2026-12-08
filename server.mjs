import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { submit } from './api.mjs';

const content = new URL('./public/', import.meta.url);
const data = new URL('./.data/', import.meta.url);
await mkdir(data, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(fileURLToPath(new URL('submissions.sqlite', data)));
db.exec(
  'CREATE TABLE IF NOT EXISTS submissions (key TEXT PRIMARY KEY, body TEXT NOT NULL, fingerprint TEXT NOT NULL)',
);
const write = db.prepare('INSERT INTO submissions VALUES (?, ?, ?) ON CONFLICT(key) DO NOTHING');
const lookup = db.prepare('SELECT fingerprint FROM submissions WHERE key = ?');
function insert(key, record, fingerprint) {
  return (
    write.run(key, JSON.stringify(record), fingerprint).changes > 0 ||
    lookup.get(key)?.fingerprint === fingerprint
  );
}
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  mjs: 'text/javascript',
  ttf: 'font/ttf',
  webp: 'image/webp',
  png: 'image/png',
  txt: 'text/plain',
};
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + req.headers.host);
    if (url.pathname.startsWith('/api/')) {
      const options = { method: req.method, headers: req.headers };
      if (!['GET', 'HEAD'].includes(req.method))
        Object.assign(options, { body: Readable.toWeb(req), duplex: 'half' });
      const response = await submit(new Request(url, options), insert);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405).end();
      return;
    }
    const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!/^(?:[a-z0-9-]+\/)*[\w-]+\.[a-z0-9]+$/i.test(path)) {
      res.writeHead(404).end();
      return;
    }
    const bytes = await readFile(new URL(path, content));
    res.writeHead(200, {
      'Content-Type': types[path.split('.').pop()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, process.env.HOST || '127.0.0.1');
