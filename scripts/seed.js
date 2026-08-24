/**
 * scripts/seed.js
 * ─────────────────────────────────────────────────────────
 * Veshaa – MongoDB Seed Script
 *
 * Reads data/inventory.json and data/company.json and pushes
 * them into your MongoDB Atlas database (collection-per-type).
 * Also creates the `subscribers` collection with a unique
 * email index, ready to receive sign-up form submissions.
 *
 * Usage:
 *   1. Fill in your password in .env
 *   2. npm install           (first time only)
 *   3. node scripts/seed.js
 * ─────────────────────────────────────────────────────────
 */

'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { MongoClient, ServerApiVersion } = require('mongodb');
const fs   = require('fs');
const path = require('path');

/* ─── Config ─────────────────────────────────────────────── */
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME     = process.env.MONGODB_DB || 'veshaa';

if (!MONGODB_URI || MONGODB_URI.includes('<db_password>')) {
  console.error('\n❌  ERROR: Please set your MongoDB password in .env\n');
  console.error('   Edit .env and replace <db_password> with your actual Atlas password.\n');
  process.exit(1);
}

/* ─── Load JSON files ────────────────────────────────────── */
function loadJSON(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`❌  File not found: ${fullPath}`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
}

const inventory = loadJSON('data/inventory.json');
const company   = loadJSON('data/company.json');

/* ─── MongoDB Client ─────────────────────────────────────── */
const client = new MongoClient(MONGODB_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

/* ─── Seed Helper ────────────────────────────────────────── */
async function seedCollection(db, collectionName, docs, idField = null) {
  const col = db.collection(collectionName);

  // Drop existing data so re-running is safe (idempotent)
  const existing = await col.countDocuments();
  if (existing > 0) {
    console.log(`   ⚠️  Collection "${collectionName}" has ${existing} doc(s). Clearing before re-seed…`);
    await col.deleteMany({});
  }

  const result = await col.insertMany(docs);
  console.log(`   ✅  "${collectionName}" seeded with ${result.insertedCount} document(s).`);
  return result;
}

/* ─── Main ───────────────────────────────────────────────── */
async function seed() {
  console.log('\n🌿  Veshaa – MongoDB Seed Script\n');
  console.log(`📡  Connecting to Atlas database: "${DB_NAME}"…`);

  await client.connect();

  // Ping to confirm connection
  await client.db('admin').command({ ping: 1 });
  console.log('✅  Connected to MongoDB Atlas!\n');

  const db = client.db(DB_NAME);

  /* ── 1. Inventory ── */
  console.log('📦  Seeding products → collection: "inventory"');
  await seedCollection(db, 'inventory', inventory, 'id');

  /* ── 2. Company ── */
  console.log('🏢  Seeding company info → collection: "company"');
  // company.json is a single object, wrap in array
  await seedCollection(db, 'company', [company]);

  /* ── 3. Subscribers (empty, with unique email index) ── */
  console.log('📧  Setting up "subscribers" collection…');
  const subsCol = db.collection('subscribers');
  // Create unique index on email to prevent duplicates
  await subsCol.createIndex({ email: 1 }, { unique: true });
  const subCount = await subsCol.countDocuments();
  console.log(`   ✅  "subscribers" collection ready (${subCount} subscriber(s) currently stored).`);

  /* ── 4. Summary ── */
  console.log('\n────────────────────────────────────────────────');
  console.log('🎉  Seed complete! Collections in your database:');

  const collections = await db.listCollections().toArray();
  for (const col of collections) {
    const count = await db.collection(col.name).countDocuments();
    console.log(`    • ${col.name.padEnd(16)} → ${count} document(s)`);
  }

  console.log('\n💡  Tip: Open MongoDB Atlas → Browse Collections to view your data.');
  console.log('────────────────────────────────────────────────\n');
}

/* ─── Run ────────────────────────────────────────────────── */
seed()
  .catch(err => {
    console.error('\n❌  Seed failed:', err.message);
    process.exit(1);
  })
  .finally(() => client.close());
