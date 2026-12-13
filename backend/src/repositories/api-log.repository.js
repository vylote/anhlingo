require("../config/env");
const users = require("./user.repository");
const { MongoClient } = require("mongodb");
const url = process.env.API_LOG_MONGO_URL;
const retentionSeconds = 30 * 86400;
const { API_LOG_PAGE_SIZE } = require("../constants/monitoring.constants");
const maxPendingWrites = 50;
let collectionPromise;
let pendingWrites = 0;

function getCollection() {
  if (!collectionPromise) {
    const client = new MongoClient(url, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 1000,
      socketTimeoutMS: 1500,
    });
    collectionPromise = client.connect().then(async () => {
      const collection = client.db().collection("api_requests");
      await collection.createIndex({ at: 1 }, { expireAfterSeconds: retentionSeconds });
      await collection.createIndex({ at: -1, _id: -1 });
      return collection;
    }).catch(async error => {
      await client.close();
      collectionPromise = null;
      throw error;
    });
  }
  return collectionPromise;
}

async function record(entry) {
  if (!url || pendingWrites >= maxPendingWrites) return;
  pendingWrites++;
  try {
    const collection = await getCollection();
    await collection.insertOne(entry);
  } catch {
  } finally {
    pendingWrites--;
  }
}

function literalMatch(value) {
  return new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

async function list(page, { username, path, requestId, from, to, method, status } = {}) {
  const pageSize = API_LOG_PAGE_SIZE;
  if (!url) return { status: "disabled", entries: [], totalPages: 0 };
  try {
    const collection = await getCollection();
    const filter = {};
    if (method) filter.method = method;
    if (status === "aborted") filter.status = null;
    else if (status) {
      const first = Number(status[0]) * 100;
      filter.status = { $gte: first, $lt: first + 100 };
    }
    const conditions = [];
    if (username) conditions.push({ $or: [
      { username: literalMatch(username) },
      { username: null, userId: { $in: await users.findLogUserIds(username) } },
    ] });
    if (path) {
      const match = literalMatch(path);
      conditions.push({ $or: [{ path: match }, { route: match }] });
    }
    if (conditions.length) filter.$and = conditions;
    if (requestId) filter.requestId = literalMatch(requestId);
    if (from || to) filter.at = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
    const total = await collection.countDocuments(filter);
    const entries = await collection.find(filter)
      .sort({ at: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray();
    const ids = entries.filter(entry => !entry.username && entry.userId != null)
      .map(entry => Number(entry.userId)).filter(id => Number.isInteger(id) && id > 0 && id <= 2147483647);
    const names = new Map((await users.findLogUsernames([...new Set(ids)])).map(user => [user.id, user.username]));
    for (const entry of entries) {
      entry.username ||= names.get(Number(entry.userId)) ?? null;
    }
    return { status: "ok", entries, total, totalPages: Math.ceil(total / pageSize) };
  } catch {
    return { status: "unavailable", entries: [] };
  }
}

module.exports = { record, list };
