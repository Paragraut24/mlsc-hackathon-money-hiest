import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  mjs: 'text/javascript',
  ttf: 'font/ttf',
  webp: 'image/webp',
  png: 'image/png',
  txt: 'text/plain',
};
const assets = {};
async function collect(folder = '') {
  for (const entry of await readdir(join('public', folder), { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) await collect(path);
    else
      assets['/' + path] = [
        types[entry.name.split('.').pop()],
        (await readFile(join('public', path))).toString('base64'),
      ];
  }
}
await collect();
const constants = (await readFile('public/event.mjs', 'utf8')).replace(/^export /gm, '');
const api = (await readFile('api.mjs', 'utf8'))
  .replace(/^import [^\n]+\n/, '')
  .replace(/^export /gm, '');
const worker = `
export default { async fetch(request, env) {
  const path=new URL(request.url).pathname;
  if (path.startsWith('/api/')) return submit(request,async (key,record,fingerprint)=>{
    const created=await env.BUCKET.put(key,JSON.stringify(record),{
      onlyIf:{etagDoesNotMatch:'*'}, customMetadata:{fingerprint},
      httpMetadata:{contentType:'application/json'}
    });
    if (created) return true;
    const original=await env.BUCKET.head(key);
    return original?.customMetadata?.fingerprint===fingerprint;
  });
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
  const asset=assets[path==='/' ? '/index.html' : path];
  if (!asset) return new Response('Page not found',{status:404});
  const bytes=request.method==='HEAD' ? null : Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));
  return new Response(bytes,{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff',
    'Cache-Control':asset[0].startsWith('text/html')?'no-cache':'public, max-age=600'}});
}};`;
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
await writeFile(
  'dist/server/index.js',
  constants + api + '\nconst assets=' + JSON.stringify(assets) + ';\n' + worker,
);
