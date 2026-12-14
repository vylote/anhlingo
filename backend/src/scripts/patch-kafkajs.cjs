const fs = require("node:fs");

const file = require.resolve("kafkajs/src/network/requestQueue");
const original = "  scheduleCheckPendingRequests() {\n";
const patched = original + "    if (this.pending.length === 0) return\n";
const source = fs.readFileSync(file, "utf8");

if (!source.includes(patched)) {
  if (!source.includes(original)) {
    throw new Error("KafkaJS request queue changed. Review the idle timer patch.");
  }
  fs.writeFileSync(file, source.replace(original, patched));
}
