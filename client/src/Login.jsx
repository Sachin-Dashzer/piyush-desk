import React, { useState } from "react";
import { login } from "./api.js";

const font = "'Figtree', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const page = {
  minHeight: "100vh",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  placeItems: "center",
  background: "#F2F5F3",
  fontFamily: font,
  padding: 16,
  color: "#15231D",
};
const card = {
  background: "#fff",
  border: "1px solid #DCE4DF",
  borderRadius: 22,
  width: "100%",
  maxWidth: 400,
  overflow: "hidden",
  boxShadow: "0 1px 2px rgba(12,59,46,.06), 0 10px 30px rgba(12,59,46,.08)",
};
const top = { background: "#0C3B2E", color: "#fff", padding: "22px 24px 20px", display: "flex", alignItems: "center", gap: 12 };
const mark = { width: 42, height: 42, borderRadius: 12, background: "#F2F5F3", color: "#0C3B2E", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 16, letterSpacing: "-.04em" };
const input = { width: "100%", padding: "13px 14px", fontSize: 16, borderRadius: 11, border: "1px solid #DCE4DF", boxSizing: "border-box", fontFamily: font, marginTop: 6 };
const btn = { width: "100%", marginTop: 14, padding: "13px 14px", fontSize: 16, fontWeight: 700, borderRadius: 11, border: 0, background: "#0C5A43", color: "#fff", cursor: "pointer", fontFamily: font };

export default function Login({ onDone }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(pw);
      onDone();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div style={page}>
      <form style={card} onSubmit={submit}>
        <div style={top}>
          <span style={mark} aria-hidden="true">PD</span>
          <span>
            <b style={{ display: "block", fontSize: 19, letterSpacing: "-.015em" }}>Piyush Desk</b>
            <small style={{ opacity: 0.75, fontSize: 13.5 }}>Tasks, team and calendar in one place</small>
          </span>
        </div>
        <div style={{ padding: "22px 24px 24px" }}>
          <label htmlFor="pw" style={{ fontSize: 14, fontWeight: 650 }}>
            Password
          </label>
          <input id="pw" type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} style={input} placeholder="Enter your desk password" />
          {err && <p style={{ color: "#C42B2B", fontSize: 14, margin: "8px 0 0" }}>{err}</p>}
          <button style={{ ...btn, opacity: busy || !pw ? 0.6 : 1 }} disabled={busy || !pw}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p style={{ margin: "14px 0 0", color: "#5B6B63", fontSize: 13.5 }}>You stay signed in on this device.</p>
        </div>
      </form>
    </div>
  );
}
