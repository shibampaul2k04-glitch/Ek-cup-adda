

const admin = require('firebase-admin');
const crypto = require('crypto');

const categories = ['tea', 'shakes', 'snacks', 'special', 'combos'];

function checkPin(pin) {
  const expected = process.env.ADMIN_PIN;
  if (typeof pin !== 'string' || !expected) return false;

  const a = Buffer.from(pin);
  const b = Buffer.from(expected);

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function getDatabase() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    throw new Error('Firebase configuration is missing');
  }

  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    );

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  return admin.firestore();
}

function validMenus(menus) {
  if (!menus || typeof menus !== 'object' || Array.isArray(menus)) {
    return false;
  }

  return categories.every(category =>
    Array.isArray(menus[category]) &&
    menus[category].length <= 200 &&
    menus[category].every(item =>
      Array.isArray(item) &&
      (item.length === 2 || item.length === 3) &&
      typeof item[0] === 'string' &&
      item[0].trim().length > 0 &&
      item[0].length <= 120 &&
      !/[<>]/.test(item[0]) &&
      typeof item[1] === 'number' &&
      Number.isFinite(item[1]) &&
      item[1] >= 0 &&
      item[1] <= 100000 &&
      (item.length === 2 || typeof item[2] === 'boolean')
    )
  );
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const db = getDatabase();
      const doc = await db.collection('appData').doc('menu').get();

      return res.status(200).json({
        menus: doc.exists ? doc.data().menus : null
      });
    } catch (error) {
      console.error('Menu load error:', error.message);
      return res.status(500).json({ error: 'Menu load failed' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string'
      ? JSON.parse(req.body)
      : req.body;

    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid request' });
    }

    if (!checkPin(body.pin)) {
      return res.status(401).json({ error: 'Incorrect PIN' });
    }

    if (body.action === 'verify') {
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'save') {
      if (!validMenus(body.menus)) {
        return res.status(400).json({ error: 'Invalid menu data' });
      }

      const db = getDatabase();

      await db.collection('appData').doc('menu').set({
        menus: body.menus,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (error) {
    console.error('API error:', error.message);
    return res.status(500).json({ error: 'Server }
};
