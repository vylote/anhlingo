const http = require("http");
const { performance } = require("perf_hooks");

const BASE_URL = process.env.LOAD_TEST_URL || "http://localhost:5000";
const CONCURRENCY = Number(process.env.CONCURRENCY || 1000);
const TOTAL_REQUESTS = Number(process.env.TOTAL_REQUESTS || 1000);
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

async function main() {
  console.log("=== TEST 1: KIEM THU TAI 1.000 NGUOI DUNG DONG THOI (TY LE LOI < 1%) ===");
  console.log(`Target: ${BASE_URL}/api/v1/words/search`);
  console.log(`Concurrency: ${CONCURRENCY} | Total requests: ${TOTAL_REQUESTS}`);

  const testStart = performance.now();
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
  const totalTimeMs = performance.now() - testStart;

  const success = results.filter((r) => r.ok).length;
  const failed = results.length - success;
  const errorRate = (failed / results.length) * 100;
  const rps = (results.length / (totalTimeMs / 1000)).toFixed(2);

  console.table({
    "Tong request": results.length,
    "Thanh cong (2xx)": success,
    "Loi": failed,
    "Ty le loi (%)": Number(errorRate.toFixed(2)),
    "Thoi gian tong (ms)": Number(totalTimeMs.toFixed(2)),
    "Throughput (req/s)": Number(rps),
  });

  console.log(
    `\nDanh gia chi tieu:\n- Ty le loi < 1%: ${errorRate < 1 ? "DAT" : "KHONG DAT"} (${errorRate.toFixed(2)}%)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
