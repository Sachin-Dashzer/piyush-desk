import express from "express";
import mongoose from "mongoose";
import { cfg, checkConfig } from "./config.js";
import { createApp } from "./app.js";
import { startScheduler } from "./lib/scheduler.js";

/* A connection string carries the password. Never let one reach a log or a reply. */
const scrub = (s) => { s = String(s == null ? "" : s); const i = s.indexOf("://"), j = s.indexOf("@", i); return i < 0 || j < 0 ? s : s.slice(0, i + 3) + "***@" + s.slice(j + 1); };

/* Desk used to exit when a setting was missing or the database refused it, which on a
   host that only reports "application exited" leaves nothing to go on. It now stays up
   and says why on /health, and serves nothing else – a half-configured Desk must never
   hand out data or accept a sign-in. */
const missing = checkConfig();
let fault = missing.length ? "Missing settings: " + missing.join(", ") : "";
let dbFault = false;

if (!fault) {
  if (process.env.DESK_MEMORY_DB === "1") {
    console.warn("DESK_MEMORY_DB=1 – demo mode: tasks are kept in memory only and lost on restart. WhatsApp replies need MongoDB.");
  } else {
    try {
      // 10s, not the 30s default: on a container host a boot that stalls that long is killed
      // before it can report anything, and a web request should not wait half a minute either.
      await mongoose.connect(cfg.mongoUri, { serverSelectionTimeoutMS: 10000 });
      console.log("MongoDB connected");
    } catch (e) {
      fault = "MongoDB: " + scrub(e && e.message ? e.message : e);
      dbFault = true;
    }
  }
}

if (fault) {
  console.error("Desk cannot start – " + fault);
  const stub = express();
  stub.get("/health", (req, res) => res.status(503).json({ ok: false, error: "not_started", detail: fault }));
  stub.use((req, res) => res.status(503).type("text/plain").send("Piyush Desk is not configured. See /health."));
  stub.listen(cfg.port, () => console.error(`Answering 503 on :${cfg.port} until this is fixed.`));
  // A database that refuses now may accept in a minute, so hand back to the host and let it
  // retry. A missing setting will not fix itself: stay up and keep saying what is missing.
  if (dbFault) setTimeout(() => process.exit(1), 120000).unref();
} else {

const app = createApp();
app.listen(cfg.port, () => {
  console.log(`Piyush Desk server on :${cfg.port}`);
  if (cfg.publicUrl) {
    console.log(`  App:      ${cfg.publicUrl}/`);
    console.log(`  Webhook:  ${cfg.publicUrl}/whatsapp/webhook`);
    if (cfg.connectorToken) console.log(`  MCP:      ${cfg.publicUrl}/mcp/<CONNECTOR_TOKEN>`);
  }
  startScheduler();
});

}
