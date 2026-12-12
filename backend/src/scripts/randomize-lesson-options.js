require("../config/env");
const repository = require("../repositories/word-question.repository");
const db = require("../config/db");
const { safeErrorSummary } = require("../utils/safe-error");
(async () => {
  try { console.log(JSON.stringify(await repository.randomizeBankOptions())); }
  catch (error) { console.error(safeErrorSummary(error)); process.exitCode = 1; }
  finally { await db.pool.end(); }
})();
