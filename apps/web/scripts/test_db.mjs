import pg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local' });

const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });

async function verify() {
    await client.connect();
    const res = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
  `);
    console.log('Tables in DB:', res.rows.map(r => r.table_name));
    await client.end();
}
verify();
