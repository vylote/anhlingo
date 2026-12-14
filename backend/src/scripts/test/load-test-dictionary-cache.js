const http = require("http");
const { performance } = require("perf_hooks");

const BASE_URL = process.env.LOAD_TEST_URL || "http://localhost:5000";
const CONCURRENCY = Number(process.env.CONCURRENCY || 50);
const TOTAL_REQUESTS = Number(process.env.TOTAL_REQUESTS || 500);
const WORDS = ["hello", "book", "learn", "study", "english"];

function requestOnce(url) {
  return new Promise((resolve) => {
    const start = performance.now();
    const req = http.get(url, (res) => {
      res.resume();
      res.on("end", () => {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          durationMs: performance.now() - start,
        });
      });
    });

    req.on("error", (err) => {
      resolve({
        ok: false,
        status: 0,
        error: err.code || err.message,
        durationMs: performance.now() - start,
      });
    });

    req.setTimeout(10000, () => req.destroy(new Error("TIMEOUT")));
  });
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function main() {
  console.log("=== TEST 2: TRA CUU TU DIEN TRUNG CACHE (< 100 MS) ===");
  console.log(`Target: ${BASE_URL}/api/v1/words/search`);
  console.log(`Concurrency: ${CONCURRENCY} | Total requests: ${TOTAL_REQUESTS}`);

  console.log("\n[1/2] Dang warm-up Redis cache...");
  for (const w of WORDS) {
    const warm = await requestOnce(
      `${BASE_URL}/api/v1/words/search?q=${encodeURIComponent(w)}`,
    );
    if (!warm.ok) {
      console.error(`Warm-up that bai cho "${w}" (status=${warm.status}, err=${warm.error || "none"}).`);
      process.exit(1);
    }
  }
  console.log("Warm-up thanh cong.");

  console.log("\n[2/2] Dang do thoi gian phan hoi trung cache...");
  const results = [];
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < TOTAL_REQUESTS) {
      const i = nextIdx++;
      const word = WORDS[i % WORDS.length];
      results.push(
        await requestOnce(`${BASE_URL}/api/v1/words/search?q=${encodeURIComponent(word)}`),
      );
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, TOTAL_REQUESTS) }, () => worker()),
  );

  const durations = results.map((r) => r.durationMs).sort((a, b) => a - b);
  const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
  const min = durations[0] || 0;
  const max = durations[durations.length - 1] || 0;
  const p50 = percentile(durations, 50);
  const p95 = percentile(durations, 95);
  const p99 = percentile(durations, 99);

  console.table({
    "Tong request": results.length,
    "Min (ms)": Number(min.toFixed(2)),
    "Avg (ms)": Number(avg.toFixed(2)),
    "P50 (ms)": Number(p50.toFixed(2)),
    "P95 (ms)": Number(p95.toFixed(2)),
    "P99 (ms)": Number(p99.toFixed(2)),
    "Max (ms)": Number(max.toFixed(2)),
  });

  console.log(
    `\nDanh gia chi tieu:\n- Phan hoi P95 < 100ms: ${p95 < 100 ? "DAT" : "KHONG DAT"} (${p95.toFixed(2)} ms)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
