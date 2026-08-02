const { Client } = require('pg');

const client = new Client({
  user: 'admindb_lms_nortis',
  password: '5:uoOV94D(,7',
  database: 'db_lms_nortis',
  host: '188.166.181.19',
  port: 5432,
  ssl: false
});

async function main() {
  try {
    await client.connect();
    
    console.log("Querying database tables...");
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    for (let table of tablesRes.rows.map(r => r.table_name)) {
      const colsRes = await client.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [table]);
      console.log(`=== ${table} ===`);
      console.log(colsRes.rows.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }

  } catch (err) {
    console.error("Error:", err);
  } finally {
    await client.end();
  }
}

main();
