import express from "express"
import dotenv from "dotenv";
dotenv.config();
import authRoutes from "./routes/auth.js"
import chatRoutes from "./routes/chat.js"
import casesRoutes from "./routes/cases.js"
import analyticsRoutes from "./routes/analytics.js"
import networkRoutes from "./routes/network.js"
import exportRoutes from "./routes/pdfexpo.js"
import { verifyToken, requireRole } from "./middleware/auth.js"

const app = express()

app.use((req, res, next) => {
  console.log("METHOD:", req.method, "URL:", req.originalUrl);
  next();
});

const allowedOrigin = "https://ksp-crime-ai-udptzfqn.onslate.in";

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", allowedOrigin);
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  next();
});

// text/plain body ko manually JSON parse karega — preflight avoid karne ke liye
app.use(express.text({ type: "text/plain", limit: "5mb" }));
app.use((req, res, next) => {
  if (typeof req.body === "string" && req.body.length) {
    try {
      req.body = JSON.parse(req.body);
    } catch (e) {
      // JSON nahi hai to as-is chhod do
    }
  }
  next();
});

// fallback — Postman/testing ke liye normal JSON bhi accept karo
app.use(express.json());

// manual cookie parser
app.use((req, res, next) => {
  req.cookies = {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(";").forEach(pair => {
      const [key, ...v] = pair.trim().split("=");
      req.cookies[key] = decodeURIComponent(v.join("="));
    });
  }
  next();
});

app.get("/env-test", (req, res) => {
  res.json({
    jwt: !!process.env.JWT_SECRET,
    db: !!process.env.DATABASE_URL,
    port: process.env.X_ZOHO_CATALYST_LISTEN_PORT
  });
});

app.use("/auth",      authRoutes)
app.use("/chat",      chatRoutes)
app.use("/cases",     casesRoutes)
app.use("/analytics", analyticsRoutes)
app.use("/network",   networkRoutes)
app.use("/export",    exportRoutes)

app.get("/health", (req, res) => {
  res.json({ status: "ok", version: "v5-final" });
});

process.on("uncaughtException", (err) => { console.error("UNCAUGHT:", err); });
process.on("unhandledRejection", (err) => { console.error("UNHANDLED:", err); });

const PORT = process.env.X_ZOHO_CATALYST_LISTEN_PORT || process.env.PORT || 5000
app.listen(PORT, () => { console.log(`Server on port ${PORT}`) })