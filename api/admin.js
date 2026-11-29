import { list, del } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

const h = (s) => createHash('sha256').update(String(s)).digest();

function passwordValida(pw) {
  const attesa = process.env.ADMIN_PASSWORD;
  if (!attesa || typeof pw !== 'string' || !pw) return false;
  return timingSafeEqual(h(pw), h(attesa));
}

function leggiBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch { b = {}; } }
  return b && typeof b === 'object' ? b : {};
}

async function tutte() {
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: 'iscrizioni/', cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);

  const righe = await Promise.all(blobs.map(async (b) => {
    try {
      const r = await fetch(b.url, { cache: 'no-store' });
      if (!r.ok) return null;
      const d = await r.json();
      return { id: b.pathname, nome: d.nome, haPreferenza: !!d.haPreferenza, preferenza: d.preferenza || '', data: d.data || b.uploadedAt };
    } catch { return null; }
  }));
  return righe.filter(Boolean).sort((a, b) => String(a.data).localeCompare(String(b.data)));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metodo non consentito' });
  }
  const body = leggiBody(req);
  if (!passwordValida(body.password)) {
    await new Promise((r) => setTimeout(r, 600));
    return res.status(401).json({ error: 'Password errata' });
  }

  try {
    if (body.azione === 'elimina') {
      const id = String(body.id || '');
      if (!id.startsWith('iscrizioni/')) return res.status(400).json({ error: 'ID non valido' });
      const { blobs } = await list({ prefix: id, limit: 1 });
      if (blobs[0] && blobs[0].pathname === id) await del(blobs[0].url);
      return res.status(200).json({ ok: true });
    }
    return res.status(200).json({ iscrizioni: await tutte() });
  } catch (e) {
    console.error('Errore area riservata', e);
    return res.status(500).json({ error: 'Errore del server' });
  }
}
