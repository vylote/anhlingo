const db = require("../config/db");

async function withTransaction(operation) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Không thể rollback transaction:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = withTransaction;
