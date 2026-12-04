// GET /api/catalogo — catálogo em JSON para o site (cache de 5 min na CDN).
import { buildCatalog, DEFAULT_ROOT_ID } from '../lib/catalogo.js';

export default async function handler(req, res) {
  try {
    const { categories, products } = await buildCatalog({
      rootId: process.env.DRIVE_ROOT_ID || DEFAULT_ROOT_ID,
      sheetId: process.env.CATALOGO_SHEET_ID,
    });
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    res.status(200).json({ updatedAt: new Date().toISOString(), categories, products });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Não foi possível ler o catálogo no Google Drive.', detail: String(err && err.message) });
  }
}
