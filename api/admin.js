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

const CATEGORIE = ['antipasto', 'primo', 'secondo', 'dolce', 'bibita', 'altro'];

const chiavePagato = (id) => 'pagati/' + id.slice('iscrizioni/'.length);
const base = (id) => id.slice('iscrizioni/'.length, -'.json'.length);
const cartellaPorta = (id) => 'porta/' + base(id) + '/';

// Cosa porta ciascuno, deciso dalla Commissione: un file nuovo a ogni modifica
// (indirizzo sempre diverso, quindi mai letto da una cache vecchia); vale il più recente.
function ultimiPorta(blobs) {
  const per = new Map();
  for (const b of blobs) {
    const k = b.pathname.split('/')[1];
    const p = per.get(k);
    if (!p || new Date(b.uploadedAt) > new Date(p.uploadedAt)) per.set(k, b);
  }
  return per;
}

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
  const [pagatiBlob, portaBlob, blobs] = await Promise.all([elenco('pagati/'), elenco('porta/'), elenco('iscrizioni/')]);
  const pagati = new Set(pagatiBlob.map((b) => b.pathname));
  const porta = ultimiPorta(portaBlob);

  const righe = await Promise.all(blobs.map(async (b) => {
    try {
      const r = await fetch(b.url, { cache: 'no-store' });
      if (!r.ok) return null;
      const d = await r.json();
      let testoPorta = null, categoria = '';
      const pb = porta.get(base(b.pathname));
      if (pb) {
        const rp = await fetch(pb.url, { cache: 'no-store' });
        if (rp.ok) { const jp = await rp.json(); testoPorta = String(jp.testo || ''); categoria = CATEGORIE.includes(jp.categoria) ? jp.categoria : ''; }
      }
      return { id: b.pathname, porta: testoPorta, categoria, pagato: pagati.has(chiavePagato(b.pathname)), nome: d.nome, haPreferenza: !!d.haPreferenza, preferenza: d.preferenza || '', data: d.data || b.uploadedAt };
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

    if (body.azione === 'porta') {
      if (!idValido) return res.status(400).json({ error: 'ID non valido' });
      const testo = String(body.testo ?? '').trim().slice(0, 500);
      const categoria = CATEGORIE.includes(body.categoria) ? body.categoria : '';
      const vecchi = await elenco(cartellaPorta(id));
      if (testo || categoria) {
        await put(cartellaPorta(id) + Date.now() + '.json', JSON.stringify({ testo, categoria, data: new Date().toISOString() }), {
          access: 'public', addRandomSuffix: true, contentType: 'application/json',
        });
      }
      if (vecchi.length) await del(vecchi.map((b) => b.url));
      return res.status(200).json({ ok: true, porta: testo || categoria ? testo : null, categoria });
    }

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
      const daEliminare = marcatori.map((b) => b.url).concat((await elenco(cartellaPorta(id))).map((b) => b.url));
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
