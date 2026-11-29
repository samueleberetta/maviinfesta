import { list, del, put } from '@vercel/blob';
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

const chiavePagato = (id) => 'pagati/' + id.slice('iscrizioni/'.length);

async function elenco(prefix) {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

async function tutte() {
  const pagati = new Set((await elenco('pagati/')).map((b) => b.pathname));
  const blobs = await elenco('iscrizioni/');

  const righe = await Promise.all(blobs.map(async (b) => {
    try {
      const r = await fetch(b.url, { cache: 'no-store' });
      if (!r.ok) return null;
      const d = await r.json();
      return { id: b.pathname, pagato: pagati.has(chiavePagato(b.pathname)), nome: d.nome, haPreferenza: !!d.haPreferenza, preferenza: d.preferenza || '', data: d.data || b.uploadedAt };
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
    const id = String(body.id || '');
    const idValido = /^iscrizioni\/[\w.-]+\.json$/.test(id);

    if (body.azione === 'elimina' || body.azione === 'pagato') {
      if (!idValido) return res.status(400).json({ error: 'ID non valido' });
      const chiave = chiavePagato(id);
      const marcatori = (await list({ prefix: chiave, limit: 10 })).blobs.filter((b) => b.pathname === chiave);

      if (body.azione === 'pagato') {
        if (body.pagato === true) {
          if (!marcatori.length) {
            await put(chiave, JSON.stringify({ pagato: true, data: new Date().toISOString() }), {
              access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
            });
          }
        } else if (marcatori.length) {
          await del(marcatori.map((b) => b.url));
        }
        return res.status(200).json({ ok: true, pagato: body.pagato === true });
      }

      const { blobs } = await list({ prefix: id, limit: 1 });
      const daEliminare = marcatori.map((b) => b.url);
      if (blobs[0] && blobs[0].pathname === id) daEliminare.push(blobs[0].url);
      if (daEliminare.length) await del(daEliminare);
      return res.status(200).json({ ok: true });
    }
    return res.status(200).json({ iscrizioni: await tutte() });
  } catch (e) {
    console.error('Errore area riservata', e);
    return res.status(500).json({ error: 'Errore del server' });
  }
}
