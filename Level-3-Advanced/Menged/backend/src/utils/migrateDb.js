require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const db = require('../config/db');

const DB_DIR = path.resolve(__dirname, '../../../database');

/**
 * Ensures the target database exists before running schema/migration scripts.
 */
const ensureDatabaseExists = async () => {
  if (process.env.DATABASE_URL) {
    // Cloud providers (Render, Railway, Neon, Supabase) pre-provision the target database
    return;
  }
  const dbName = process.env.DB_NAME || 'menged_db';
  const adminClient = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    port: parseInt(process.env.DB_PORT || '5432', 10),
  });
  await adminClient.connect();
  try {
    const res = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = $1;`, [dbName]);
    if (res.rows.length === 0) {
      console.log(`Database "${dbName}" not found -> creating it...`);
      await adminClient.query(`CREATE DATABASE "${dbName.replace(/"/g, '')}";`);
    }
  } finally {
    await adminClient.end();
  }
};

/**
 * Inspects PostgreSQL and runs either the non-destructive Level 1 -> Level 2 migration
 * (if `opportunities` already exists) or the fresh Level 2 schema, followed by seed.sql.
 */
const migrateDb = async () => {
  try {
    await ensureDatabaseExists();
    const tableCheck = await db.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name;`
    );
    const existingTables = tableCheck.rows.map((r) => r.table_name);
    console.log('Existing tables before migration:', existingTables);

    const hasLevel1Opportunities = existingTables.includes('opportunities');
    const hasLevel2Users = existingTables.includes('users');

    if (hasLevel1Opportunities) {
      console.log('Detected existing opportunities table -> running migrate_from_level1.sql...');
      const migrateSql = fs.readFileSync(path.join(DB_DIR, 'migrate_from_level1.sql'), 'utf8');
      await db.query(migrateSql);
    } else if (!hasLevel2Users) {
      console.log('Empty database -> running fresh schema.sql...');
      const schemaSql = fs.readFileSync(path.join(DB_DIR, 'schema.sql'), 'utf8');
      await db.query(schemaSql);
    }

    console.log('Applying Level 3 notifications migration (idempotent)...');
    const level3Sql = fs.readFileSync(path.join(DB_DIR, 'migrate_from_level2.sql'), 'utf8');
    await db.query(level3Sql);

    console.log('Applying platform upgrades migration (idempotent)...');
    const v4Sql = fs.readFileSync(path.join(DB_DIR, 'migrate_v4_upgrades.sql'), 'utf8');
    await db.query(v4Sql);

    console.log('Cleaning any legacy placeholder URLs and applying seed.sql...');
    await db.query(`DELETE FROM opportunities WHERE source_url LIKE '%example.com%' OR application_url LIKE '%example.com%';`);
    const seedSql = fs.readFileSync(path.join(DB_DIR, 'seed.sql'), 'utf8');
    await db.query(seedSql);

    const afterCheck = await db.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name;`
    );
    const catCount = await db.query(`SELECT COUNT(*)::INTEGER AS c FROM categories;`);
    const oppCount = await db.query(`SELECT COUNT(*)::INTEGER AS c FROM opportunities;`);

    console.log('Tables after migration:', afterCheck.rows.map((r) => r.table_name));
    console.log(`Categories: ${catCount.rows[0].c}, Opportunities: ${oppCount.rows[0].c}`);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
};

migrateDb();
