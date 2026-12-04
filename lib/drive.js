// Acesso de leitura às pastas e arquivos públicos ("qualquer pessoa com o link") do Google Drive.
import { decodeHtml } from './parse.js';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';

export async function fetchText(url, tries = 2) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

const NON_IMG_EXT = /\.(txt|pdf|docx?|xlsx?|csv|mp4|mov|zip|rar)$/i;

// Lista o conteúdo de uma pasta pública: [{ id, title, type: folder|doc|sheet|txt|image|other }]
export async function listFolder(id) {
  const html = await fetchText(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}`);
  return html
    .split('class="flip-entry"')
    .slice(1)
    .map((chunk) => {
      const fid = (chunk.match(/id="entry-([^"]+)"/) || [])[1];
      const href = decodeHtml((chunk.match(/<a href="([^"]+)"/) || [])[1] || '');
      const title = decodeHtml((chunk.match(/class="flip-entry-title">([^<]*)</) || [])[1] || '').trim();
      if (!fid) return null;
      let type;
      if (href.includes('/drive/folders/')) type = 'folder';
      else if (href.includes('docs.google.com/document')) type = 'doc';
      else if (href.includes('docs.google.com/spreadsheets')) type = 'sheet';
      else if (href.includes('docs.google.com/')) type = 'other';
      else if (NON_IMG_EXT.test(title)) type = /\.txt$/i.test(title) ? 'txt' : 'other';
      else type = 'image';
      return { id: fid, title, type };
    })
    .filter(Boolean);
}

export const readSheetCsv = (id) => fetchText(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?format=csv`);

export const readTextFile = (entry) =>
  entry.type === 'doc'
    ? fetchText(`https://docs.google.com/document/d/${entry.id}/export?format=txt`)
    : fetchText(`https://drive.google.com/uc?export=download&id=${entry.id}`);

// Limita quantas leituras ao Drive acontecem ao mesmo tempo.
export function limiter(max) {
  let active = 0;
  const queue = [];
  const next = () => {
    if (active >= max || !queue.length) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    fn().then(resolve, reject).finally(() => { active--; next(); });
  };
  return (fn) => new Promise((resolve, reject) => { queue.push({ fn, resolve, reject }); next(); });
}
