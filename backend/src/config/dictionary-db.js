require("./env");
const { Pool } = require("pg");
const { LOOKUP_TIMEOUT_MS, LOOKUP_POOL_SIZE } = require("../constants/dictionary.constants");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: LOOKUP_POOL_SIZE, connectionTimeoutMillis: LOOKUP_TIMEOUT_MS, statement_timeout: LOOKUP_TIMEOUT_MS, query_timeout: LOOKUP_TIMEOUT_MS + 1000, allowExitOnIdle: true });
pool.on("error", error => console.warn("[Dictionary DB]", error.code || error.name));
module.exports = { query: (...args) => pool.query(...args), close: () => pool.end() };
