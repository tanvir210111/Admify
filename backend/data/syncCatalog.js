import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import connectDB from '../config/db.js';
import Country from '../models/Country.js';
import University from '../models/University.js';
import Scholarship from '../models/Scholarship.js';
import devStore from '../utils/devStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const loadJson = (fn) => JSON.parse(fs.readFileSync(path.join(__dirname, fn), 'utf-8'));

export const syncCatalog = async () => {
  await connectDB();

  const countries = loadJson('countries.json');
  const universities = loadJson('universities.json');
  const scholarships = loadJson('scholarships.json');

  if (mongoose.connection.readyState === 1) {
    // 1. Upsert all 20 Countries
    for (const c of countries) {
      const { _id, ...payload } = c;
      await Country.findOneAndUpdate(
        { $or: [{ code: payload.code }, { name: payload.name }] },
        { $set: payload },
        { upsert: true, new: true }
      );
    }

    // 2. Upsert all 62 Universities (preserve alias slug oxford vs university-of-oxford cleanly)
    for (const u of universities) {
      const existing = await University.findOne({
        $or: [
          { slug: u.slug.toLowerCase() },
          { name: new RegExp(`^${u.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
          ...(u.slug === 'oxford-university' ? [{ slug: 'university-of-oxford' }] : []),
        ],
      });
      if (existing) {
        Object.assign(existing, u, { slug: existing.slug || u.slug });
        await existing.save();
      } else {
        await University.create(u);
      }
    }

    // 3. Upsert all 42 Scholarships
    for (const s of scholarships) {
      await Scholarship.findOneAndUpdate(
        { title: s.title },
        { $set: s },
        { upsert: true, new: true }
      );
    }

    console.log(
      `[CatalogSync MongoDB] Countries=${await Country.countDocuments()}, Universities=${await University.countDocuments()}, Scholarships=${await Scholarship.countDocuments()}`
    );
  } else {
    devStore.ensureDbFile();
    const db = devStore.read();

    for (const c of countries) {
      const idx = (db.countries || []).findIndex((ex) => ex.code === c.code || ex.name === c.name);
      if (idx >= 0) db.countries[idx] = { ...db.countries[idx], ...c, updatedAt: new Date().toISOString() };
      else db.countries.push({ ...c, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }

    for (const u of universities) {
      const idx = (db.universities || []).findIndex(
        (ex) =>
          (ex.slug && ex.slug.toLowerCase() === u.slug.toLowerCase()) ||
          (ex.name && ex.name.toLowerCase() === u.name.toLowerCase()) ||
          (u.slug === 'oxford-university' && ex.slug === 'university-of-oxford')
      );
      if (idx >= 0) db.universities[idx] = { ...db.universities[idx], ...u, updatedAt: new Date().toISOString() };
      else db.universities.push({ _id: `674e1a0b1234567890un${String(db.universities.length + 1).padStart(4, '0')}`, ...u, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }

    for (const s of scholarships) {
      const idx = (db.scholarships || []).findIndex((ex) => ex.title?.toLowerCase() === s.title.toLowerCase());
      if (idx >= 0) db.scholarships[idx] = { ...db.scholarships[idx], ...s, updatedAt: new Date().toISOString() };
      else db.scholarships.push({ _id: `674e1a0b1234567890sc${String(db.scholarships.length + 1).padStart(4, '0')}`, ...s, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }

    devStore.write(db);
    console.log(
      `[CatalogSync DevStore] Countries=${db.countries.length}, Universities=${db.universities.length}, Scholarships=${db.scholarships.length}`
    );
  }
};

if (process.argv[1] && process.argv[1].endsWith('syncCatalog.js')) {
  syncCatalog()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[CatalogSync Error]', err);
      process.exit(1);
    });
}

export default syncCatalog;
