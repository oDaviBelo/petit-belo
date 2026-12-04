// GET /conferir (ou /api/conferir) — página que lista erros de cadastro no Drive e na planilha.
// Sem cache: sempre lê o Drive na hora. Com ?formato=json devolve JSON.
import { buildCatalog, DEFAULT_ROOT_ID } from '../lib/catalogo.js';

const n = (v, um, varios) => `<b>${v}</b>${v === 1 ? um : varios}`;
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const rootId = process.env.DRIVE_ROOT_ID || DEFAULT_ROOT_ID;
  let data;
  try {
    data = await buildCatalog({ rootId, sheetId: process.env.CATALOGO_SHEET_ID });
  } catch (err) {
    data = { categories: [], products: [], sheetUrl: null, problems: [{ level: 'erro', where: 'Pasta raiz', msg: `Não consegui abrir a pasta do Drive (${err.message}).` }] };
  }

  if (req.query && req.query.formato === 'json') {
    return res.status(200).json({ checkedAt: new Date().toISOString(), ...data });
  }

  const errors = data.problems.filter((p) => p.level === 'erro');
  const warnings = data.problems.filter((p) => p.level === 'aviso');
  const list = (items) =>
    `<ul>${items.map((p) => `<li><strong>${esc(p.where)}</strong><span>${esc(p.msg)}</span></li>`).join('')}</ul>`;
  const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Bahia', dateStyle: 'short', timeStyle: 'short' });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Conferir catálogo · Petit Belo</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  body { margin: 0; background: #FBF5EF; color: #3A2430; font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font: 600 28px/1.2 Georgia, serif; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 32px 0 10px; }
  .sub { color: #6E5560; margin: 0 0 20px; }
  .stats { display: flex; flex-wrap: wrap; gap: 10px; }
  .stat { background: #FFFDFB; border: 1px solid #EADBD3; border-radius: 14px; padding: 10px 16px; }
  .stat b { display: block; font-size: 22px; }
  .ok { background: #E1E8D8; border-radius: 14px; padding: 14px 18px; margin-top: 24px; }
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  li { background: #FFFDFB; border: 1px solid #EADBD3; border-left: 4px solid var(--c); border-radius: 10px; padding: 10px 14px; display: grid; gap: 2px; }
  li span { color: #6E5560; }
  .erros li { --c: #B3261E; }
  .avisos li { --c: #C98A1B; }
  a { color: #9B2F63; }
  .links { margin-top: 32px; display: flex; flex-wrap: wrap; gap: 16px; }
</style>
</head>
<body>
<main>
  <h1>Conferir catálogo</h1>
  <p class="sub">Lido do Drive agora, ${esc(when)}. O site em si atualiza em até 5 minutos.</p>
  <div class="stats">
    <div class="stat">${n(data.products.length, 'produto no site', 'produtos no site')}</div>
    <div class="stat">${n(data.categories.length, 'categoria', 'categorias')}</div>
    <div class="stat">${n(errors.length, 'erro', 'erros')}</div>
    <div class="stat">${n(warnings.length, 'aviso', 'avisos')}</div>
  </div>
  ${!data.problems.length ? '<p class="ok">Tudo certo: nenhum problema encontrado.</p>' : ''}
  ${errors.length ? `<h2>Erros: algo não aparece ou aparece errado</h2><div class="erros">${list(errors)}</div>` : ''}
  ${warnings.length ? `<h2>Avisos</h2><div class="avisos">${list(warnings)}</div>` : ''}
  <div class="links">
    ${data.sheetUrl ? `<a href="${esc(data.sheetUrl)}" target="_blank" rel="noopener">Abrir a planilha</a>` : ''}
    <a href="https://drive.google.com/drive/folders/${esc(rootId)}" target="_blank" rel="noopener">Abrir a pasta no Drive</a>
    <a href="/">Ver o site</a>
  </div>
</main>
</body>
</html>`);
}
