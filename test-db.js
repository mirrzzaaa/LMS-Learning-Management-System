const { Client } = require('pg');

const client = new Client({
  user: 'admindb_lms_nortis',
  password: '5:uoOV94D(,7',
  database: 'db_lms_nortis',
  host: '188.166.181.19',
  port: 5432,
  ssl: false // Try without SSL first, if fails we will try with rejection unauthorized false
});

async function main() {
  try {
    console.log("Connecting to PostgreSQL...");
    await client.connect();
    console.log("Connected successfully!");
    
    console.log("Querying tables...");
    const res = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    console.log("Tables list:");
    console.log(res.rows.map(r => r.table_name));
    
  } catch (err) {
    console.error("Database connection error:", err);
  } finally {
    await client.end();
  }
}

main();
