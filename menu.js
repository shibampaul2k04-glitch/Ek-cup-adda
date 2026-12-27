const admin = require('firebase-admin');

function getDb() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON environment variable');
    const serviceAccount = JSON.parse(raw);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  return admin.firestore();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const db = getDb();
    const ref = db.doc('public/menu');
    if (req.method === 'GET') {
      const snap = await ref.get();
      return res.status(200).json(snap.exists ? snap.data() : { menus: null });
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
    const { action, pin, menus } = req.body || {};
    const expected = process.env.ADMIN_PIN;
    if (!expected) return res.status(500).json({ ok: false, error: 'ADMIN_PIN is not configured on the server' });
    if (typeof pin !== 'string' || pin !== expected) return res.status(401).json({ ok: false, error: 'Incorrect PIN' });
    if (action === 'verify') return res.status(200).json({ ok: true });
    if (action !== 'save' || !menus || typeof menus !== 'object') return res.status(400).json({ ok: false, error: 'Invalid request' });
    const allowed = ['tea', 'shakes', 'snacks', 'special', 'combos'];
    for (const key of allowed) {
      if (!Array.isArray(menus[key])) return res.status(400).json({ ok: false, error: 'Invalid menu data' });
      for (const item of menus[key]) {
        if (!Array.isArray(item) || typeof item[0] !== 'string' || !Number.isFinite(Number(item[1])) || Number(item[1]) < 0) {
          return res.status(400).json({ ok: false, error: 'Invalid menu item' });
        }
      }
    }
    await ref.set({ menus, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Server setup error. Check Vercel environment variables.' });
  }
};
