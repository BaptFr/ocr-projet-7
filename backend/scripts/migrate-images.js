// Copie les images des livres de l'ancien Cloudinary vers le nouveau
// et met à jour imageUrl en base.
// Usage : node scripts/migrate-images.js           (simulation)
//         node scripts/migrate-images.js --apply   (applique)
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { cloudinary } = require('../middleware/cloudinary-config');
const Book = require('../models/Book');

const apply = process.argv.includes('--apply');
const newCloud = process.env.CLOUDINARY_CLOUD_NAME;

(async () => {
  if (!newCloud || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Variables CLOUDINARY_* manquantes dans .env');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const books = await Book.find();
  console.log(`${books.length} livres, nouveau cloud : ${newCloud}, mode : ${apply ? 'APPLY' : 'DRY-RUN'}`);

  for (const book of books) {
    if (book.imageUrl.includes(`res.cloudinary.com/${newCloud}/`)) {
      console.log(`= déjà migré : ${book.title}`);
      continue;
    }
    if (!apply) {
      console.log(`~ à migrer : ${book.title} <- ${book.imageUrl}`);
      continue;
    }
    // Même nom de fichier que l'original, dans le dossier "books"
    const publicId = book.imageUrl.split('/').pop().split('.')[0];
    const res = await cloudinary.uploader.upload(book.imageUrl, {
      folder: 'books',
      public_id: publicId,
      format: 'webp',
      overwrite: false,
    });
    book.imageUrl = res.secure_url;
    await book.save();
    console.log(`✔ ${book.title} -> ${res.secure_url}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error('ERREUR', e.message); process.exit(1); });
