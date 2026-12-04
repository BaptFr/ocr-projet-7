// Copie users et books d'une base vers une autre du même cluster (sans supprimer la source).
// Usage : node scripts/copy-db.js <source> <destination>
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const [src, dst] = process.argv.slice(2);
(async () => {
  if (!src || !dst) throw new Error('Usage : node scripts/copy-db.js <source> <destination>');
  await mongoose.connect(process.env.MONGODB_URI);
  const s = mongoose.connection.useDb(src).db;
  const d = mongoose.connection.useDb(dst).db;
  for (const name of ['users', 'books']) {
    const docs = await s.collection(name).find().toArray();
    const existing = await d.collection(name).countDocuments();
    if (existing > 0) { console.log(`= ${name} : destination non vide (${existing}), ignoré`); continue; }
    if (docs.length) await d.collection(name).insertMany(docs);
    console.log(`✔ ${name} : ${docs.length} documents copiés ${src} -> ${dst}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error('ERREUR', e.message); process.exit(1); });
