// Uji lokal tanpa Neon: panggil app Hono langsung (model dari LOCAL_MODEL_PATH).
import { randomBytes } from "node:crypto";

process.env.ML_API_KEY ||= randomBytes(24).toString("hex"); // kunci uji sementara, tidak dicetak
const { default: app } = await import("../functions/mlservice.ts");
const key = process.env.ML_API_KEY!;
const texts: string[] = JSON.parse(process.env.SMOKE_TEXTS ?? "[]");

const health = await app.request("/health");
console.log("health", health.status, JSON.stringify(await health.json()));
const noKey = await app.request("/predict", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ text: texts[0] }),
});
console.log("tanpa-kunci", noKey.status);
const out = [];
for (const text of texts) {
  const res = await app.request("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": key },
    body: JSON.stringify({ text, transport_mode: "BUS" }),
  });
  out.push({ status: res.status, ...(await res.json()) });
}
console.log("JSON_RESULT " + JSON.stringify(out));
