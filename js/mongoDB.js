/**
 * js/mongoDB.js
 * ─────────────────────────────────────────────────────────
 * Veshaa – Reusable MongoDB Connection Module
 *
 * Provides a singleton MongoClient for use in Node.js scripts.
 * Reads the connection URI from .env via dotenv.
 *
 * Usage in any Node script:
 *   const { getClient, getDb } = require('./mongoDB');
 *   const db  = await getDb();                   // "veshaa" db
 *   const col = db.collection('inventory');
 * ─────────────────────────────────────────────────────────
 */

'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { MongoClient, ServerApiVersion } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME     = process.env.MONGODB_DB || 'veshaa';

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is not set. Check your .env file.');
}

/* ─── Singleton client ───────────────────────────────────── */
let _client = null;

async function getClient() {
  if (_client) return _client;
  _client = new MongoClient(MONGODB_URI, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });
  await _client.connect();
  return _client;
}

async function getDb(dbName = DB_NAME) {
  const client = await getClient();
  return client.db(dbName);
}

async function closeClient() {
  if (_client) {
    await _client.close();
    _client = null;
  }
}

module.exports = { getClient, getDb, closeClient, DB_NAME };