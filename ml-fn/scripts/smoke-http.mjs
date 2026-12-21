// Uji HTTP: node scripts/smoke-http.mjs <baseUrl>  (ML_API_KEY dibaca dari env, tidak dicetak)
const base = process.argv[2].replace(/\/+$/, "");
const key = process.env.ML_API_KEY;
const texts = [
  "Bus terlambat datang sekitar satu jam di halte dekat pasar, saya jadi telat kerja.",
  "Toilet di stasiun sangat kotor dan lampunya mati.",
  "Petugas loket berbicara kasar dan tidak sopan kepada penumpang lansia.",
];
const t0 = Date.now();
const health = await fetch(`${base}/health`);
const hb = await health.json();
console.log(`GET /health -> ${health.status} (${Date.now() - t0} ms) status=${hb.status} is_mock=${hb.is_mock} device=${hb.device}`);
const post = (text, withKey) => fetch(`${base}/predict`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(withKey ? { "X-API-Key": key } : {}) },
  body: JSON.stringify({ text, transport_mode: "BUS" }),
});
const nk = await post(texts[0], false);
console.log(`POST /predict tanpa kunci -> ${nk.status} ${await nk.text()}`);
const wrong = await fetch(`${base}/predict`, { method: "POST", headers: { "Content-Type": "application/json", "X-API-Key": "salah" }, body: JSON.stringify({ text: texts[0] }) });
console.log(`POST /predict kunci salah -> ${wrong.status}`);
for (const text of texts) {
  const t = Date.now();
  const r = await post(text, true);
  const b = await r.json();
  console.log(`POST /predict dengan kunci -> ${r.status} (${Date.now() - t} ms) kategori=${b.kategori?.label} ${b.kategori?.confidence} | prioritas=${b.prioritas?.label} ${b.prioritas?.confidence} | is_mock=${b.is_mock}`);
}
const r = await post(texts[0], true);
console.log("Contoh JSON lengkap:", JSON.stringify(await r.json()));
