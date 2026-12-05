require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(helmet());
app.use(cors({ origin: (process.env.FRONTEND_ORIGIN || "https://abdelrhmankmopark-ai.github.io").split(",").map(x => x.trim()), allowedHeaders: ["Content-Type", "Authorization"], methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"] }));
app.use(express.json({ limit: "1mb" }));

const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_ANON_KEY. Copy .env.example to .env and configure them.");
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "KodeK API" }));

app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.trim() || typeof password !== "string" || password.length < 8)
    return res.status(400).json({ error: "اكتب الاسم والبريد وكلمة مرور 8 أحرف على الأقل." });
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(), password,
    options: { data: { full_name: name.trim() } }
  });
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ message: "تم إنشاء الحساب. تحقق من بريدك إذا طُلب ذلك.", user: data.user, session: data.session });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) return res.status(400).json({ error: "البريد وكلمة المرور مطلوبان." });
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) return res.status(401).json({ error: error.message });
  res.json({ user: data.user, session: data.session });
});

async function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "يجب تسجيل الدخول أولاً." });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: "جلسة غير صالحة. سجل الدخول مجددًا." });
  req.user = data.user;
  next();
}

app.get("/api/me", auth, (req, res) => res.json({ user: req.user }));

app.get("/api/courses", async (_req, res) => {
  const { data, error } = await supabase.from("courses").select("id,title,description,level,cover_url,created_at").eq("published", true).order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ courses: data });
});

app.get("/api/courses/:courseId/lessons", async (req, res) => {
  const { data, error } = await supabase.from("lessons").select("id,course_id,title,description,video_url,position").eq("course_id", req.params.courseId).order("position");
  if (error) return res.status(500).json({ error: error.message });
  res.json({ lessons: data });
});

app.get("/api/me/progress", auth, async (req, res) => {
  const { data, error } = await supabase.from("lesson_progress").select("lesson_id,completed,updated_at").eq("user_id", req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ progress: data });
});

app.post("/api/me/progress", auth, async (req, res) => {
  const { lesson_id, completed = true } = req.body || {};
  if (!lesson_id || typeof completed !== "boolean") return res.status(400).json({ error: "lesson_id و completed مطلوبان." });
  const { data, error } = await supabase.from("lesson_progress").upsert({ user_id: req.user.id, lesson_id, completed, updated_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id" }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ progress: data });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "حدث خطأ داخلي في السيرفر." });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`KodeK API listening on port ${port}`));