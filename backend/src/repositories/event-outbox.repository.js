const db = require("../config/db");
const withTransaction = require("./transaction");
const policy = require("../constants/event-delivery.constants");
class EventOutboxRepository {
  async enqueueWithin(client, events) {
    for (const event of events) {
      const payload = { ...event.payload, eventId: event.payload.eventId || require("node:crypto").randomUUID(), occurredAt: event.payload.occurredAt || new Date().toISOString() };
      await client.query("INSERT INTO event_outbox(id,topic,payload) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING", [payload.eventId,event.topic,JSON.stringify(payload)]);
    }
  }
  async enqueue(topic, events) {
    await withTransaction(async client => {
      for (const event of events) await client.query("INSERT INTO event_outbox(id,topic,payload) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING", [event.eventId,topic,JSON.stringify(event)]);
    });
  }
  async deliver(send, ids = null) {
    return withTransaction(async client => {
      const { rows } = await client.query("SELECT id,topic,payload FROM event_outbox WHERE sent_at IS NULL AND ($1::uuid[] IS NULL OR id=ANY($1::uuid[])) ORDER BY created_at,id LIMIT $2 FOR UPDATE SKIP LOCKED", [ids,policy.BATCH_SIZE]);
      for (const row of rows) {
        try {
          await send(row.topic, row.payload);
          await client.query("UPDATE event_outbox SET sent_at=NOW(),attempts=attempts+1,last_error=NULL WHERE id=$1", [row.id]);
        } catch (error) {
          await client.query("UPDATE event_outbox SET attempts=attempts+1,last_error=$2 WHERE id=$1", [row.id,String(error.code || error.name || "Error").slice(0,100)]);
          break;
        }
      }
      await client.query("DELETE FROM event_outbox WHERE sent_at < NOW()-($1*INTERVAL '1 day')", [policy.SENT_RETENTION_DAYS]);
    });
  }
}
module.exports = new EventOutboxRepository();
