import { put } from '@vercel/blob';

function leggiBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch { b = {}; } }
  return b && typeof b === 'object' ? b : {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metodo non consentito' });
  }
  const body = leggiBody(req);

  // Honeypot anti-bot: se compilato, fingi successo senza salvare.
  if (body.website) return res.status(200).json({ ok: true });

  const nome = String(body.nome ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const haPreferenza = body.haPreferenza === true || body.haPreferenza === 'si';
  const preferenza = haPreferenza ? String(body.preferenza ?? '').trim().slice(0, 500) : '';

  if (nome.length < 2) return res.status(400).json({ error: 'La Commissione necessita del tuo nome.' });
  if (haPreferenza && !preferenza) return res.status(400).json({ error: 'Hai detto di sì: scrivi cosa vorresti portare.' });

  const record = { nome, haPreferenza, preferenza, data: new Date().toISOString() };
  try {
    await put(`iscrizioni/${Date.now()}.json`, JSON.stringify(record), {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'application/json',
    });
  } catch (e) {
    console.error('Salvataggio iscrizione fallito', e);
    return res.status(500).json({ error: 'Non è stato possibile registrare l\'adesione. Riprova tra poco.' });
  }
  return res.status(200).json({ ok: true });
}
