import pg from "pg";

const { Pool } = pg;
// extracting pool

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});
// this helps in creating the pool 

export default pool;