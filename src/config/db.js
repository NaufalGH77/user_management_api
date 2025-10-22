// src/config/db.js
import pkg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // optionally: ssl: { rejectUnauthorized: false } if using some cloud providers
});

export default pool;
