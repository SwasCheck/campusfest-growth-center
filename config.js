// Public runtime config for the browser. Only values that are safe to expose:
// the Supabase URL + anon (publishable) key, and whether the Gemini proxy has a key.
module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ai: !!process.env.GEMINI_API_KEY,
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ""
  });
};
