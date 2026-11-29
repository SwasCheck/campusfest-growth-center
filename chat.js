// Vercel serverless function: thin proxy to the Gemini API so the key stays server-side.
// The browser runs the tool loop (tools execute on the dashboard's own data); this function
// only forwards one generateContent call at a time and never sees or stores the key client-side.
const MAX_BODY_CHARS = 200000;
const MAX_TURNS = 40;

function cleanSchema(s) {
  // Gemini accepts an OpenAPI subset: drop unsupported keywords, and omit empty "properties".
  if (!s || typeof s !== "object") return s;
  if (Array.isArray(s)) return s.map(cleanSchema);
  const o = {};
  for (const k of Object.keys(s)) {
    if (k === "additionalProperties" || k === "$schema") continue;
    o[k] = cleanSchema(s[k]);
  }
  if (o.type === "object" && o.properties && !Object.keys(o.properties).length) delete o.properties;
  return o;
}

async function callGemini(body, env, fetchImpl) {
  const key = env.GEMINI_API_KEY;
  if (!key) return { status: 503, json: { error: "GEMINI_API_KEY is not set on the server" } };
  const model = env.GEMINI_MODEL || "gemini-3.8-flash";
  if (!body || !Array.isArray(body.contents) || !body.contents.length || body.contents.length > MAX_TURNS)
    return { status: 400, json: { error: "contents must be a non-empty array (max " + MAX_TURNS + " turns)" } };
  if (JSON.stringify(body).length > MAX_BODY_CHARS) return { status: 413, json: { error: "request too large" } };
  const payload = {
    contents: body.contents,
    generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
  };
  if (typeof body.system === "string" && body.system) payload.systemInstruction = { parts: [{ text: body.system.slice(0, 8000) }] };
  if (Array.isArray(body.tools) && body.tools.length) {
    payload.tools = [{ functionDeclarations: body.tools.slice(0, 20).map(t => ({
      name: String(t.name).slice(0, 64), description: String(t.description || "").slice(0, 1000), parameters: cleanSchema(t.parameters) })) }];
  }
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  let r;
  try {
    r = await fetchImpl(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(payload) });
  } catch (e) { return { status: 502, json: { error: "could not reach Gemini: " + e.message } }; }
  let j; try { j = await r.json(); } catch (e) { j = {}; }
  if (!r.ok) return { status: r.status === 429 ? 429 : 502, json: { error: (j.error && j.error.message) || ("Gemini returned HTTP " + r.status), code: r.status } };
  const c = j.candidates && j.candidates[0];
  if (!c || !c.content) return { status: 502, json: { error: "empty response from Gemini" + (c && c.finishReason ? " (" + c.finishReason + ")" : "") } };
  // parts are returned unchanged so thoughtSignature values survive the round trip
  return { status: 200, json: { content: c.content, finishReason: c.finishReason || null, model } };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const out = await callGemini(req.body, process.env, fetch);
  res.status(out.status).json(out.json);
}
module.exports = handler;
module.exports.callGemini = callGemini;
module.exports.cleanSchema = cleanSchema;
