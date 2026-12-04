// GET /api/catalogo — catálogo em JSON para o site.
//
// Cache na CDN da Vercel:
// - leitura normal: 1 minuto (e até 10 min servindo a cópia anterior enquanto busca a nova);
// - leitura suspeita (nenhum produto, ou algum produto sem fotos): só 15 segundos e sem
//   reaproveitar cópia velha. Isso acontece, por exemplo, logo depois de mudar o
//   compartilhamento da pasta, quando o Google ainda está aplicando a permissão.
import { buildCatalog, DEFAULT_ROOT_ID } from '../lib/catalogo.js';

export const isSuspicious = (products) => !products.length || products.some((p) => !p.images.length);

export default async function handler(req, res) {
  try {
    const { categories, products } = await buildCatalog({
      rootId: process.env.DRIVE_ROOT_ID || DEFAULT_ROOT_ID,
      sheetId: process.env.CATALOGO_SHEET_ID,
    });
    res.setHeader(
      'Cache-Control',
      isSuspicious(products) ? 'public, s-maxage=15' : 'public, s-maxage=60, stale-while-revalidate=600'
    );
    res.status(200).json({ updatedAt: new Date().toISOString(), categories, products });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Não foi possível ler o catálogo no Google Drive.', detail: String(err && err.message) });
  }
}
