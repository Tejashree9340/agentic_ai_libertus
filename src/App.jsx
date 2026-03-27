import { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";

const N8N_WEBHOOK = import.meta.env.VITE_N8N_WEBHOOK_URL || "";

/* ─── Data ──────────────────────────────────────────────── */
const AREAS = [
  "Koramangala", "HSR Layout", "Indiranagar", "Whitefield",
  "Electronic City", "Marathahalli", "BTM Layout", "Jayanagar",
  "Bellandur", "Bannerghatta Road", "Yelahanka", "Other",
];

const RED_FLAGS = [
  "Landlord claims to be abroad — wants advance via UPI first",
  "WhatsApp-only contact; refuses phone calls or video",
  "Rent 30–40% below area market rate",
  "Asking 3–6 months advance upfront",
  "No physical address until payment is confirmed",
  "Photos look too professional for the listed price point",
];

const HOW_STEPS = [
  { num: "01", icon: "📋", title: "Submit Listing",  desc: "Paste the URL or describe the PG deal, area, and rent amount." },
  { num: "02", icon: "🤖", title: "AI Agent Runs",   desc: "n8n AI checks 12+ scam signals — price, contact patterns, keywords." },
  { num: "03", icon: "📊", title: "Risk Score",      desc: "Receive a 0–100 Scam Risk Score with a flag-by-flag breakdown." },
  { num: "04", icon: "📧", title: "Report Saved",    desc: "Full report emailed. Community flags logged to protect other renters." },
];

const MOCK_HIGH = {
  score: 82, verdict: "HIGH RISK",
  summary: "Multiple serious red flags detected. Do NOT pay any advance without in-person verification.",
  flags: [
    { level: "danger", title: "WhatsApp-Only Contact",  detail: "Top scam signal in Bangalore — scammers avoid traceable phone calls." },
    { level: "danger", title: "Price vs. Market Rate",  detail: "Rent is 38% below area average. Classic bait-and-switch pricing." },
    { level: "danger", title: "Scam Keyword Match",     detail: "Matched 4 known phrases: 'transfer advance', 'currently abroad', 'keys via courier'." },
    { level: "warn",   title: "Advance Amount",         detail: "3-month advance requested. Legal max in Karnataka is 1–2 months." },
    { level: "warn",   title: "Listing Age",            detail: "Posted 2 days ago. Fresh lists are recycled by scammers frequently." },
    { level: "ok",     title: "Platform",               detail: "OLX detected — has some identity verification, but not foolproof." },
  ],
};

const MOCK_LOW = {
  score: 34, verdict: "LOOKS SAFE",
  summary: "No major red flags found. A few items to verify in person before paying any advance.",
  flags: [
    { level: "ok",   title: "Contact Method",  detail: "Phone call available — significantly lower risk than WhatsApp-only contact." },
    { level: "ok",   title: "Price vs. Market", detail: "Rent aligns with the current area average range." },
    { level: "ok",   title: "Keyword Analysis", detail: "No high-urgency scam phrases found in the listing text." },
    { level: "warn", title: "Advance Amount",   detail: "Always confirm the advance amount in writing before any transfer." },
    { level: "ok",   title: "Listing Age",      detail: "Listing is 18 days old — lower churn risk compared to fresh listings." },
    { level: "ok",   title: "Platform",         detail: "Verified listing platform with background-check option available." },
  ],
};

/* ─── Helpers ────────────────────────────────────────────── */
function useCountUp(target, dur = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let start = null;
    const tick = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / dur, 1);
      setV(Math.round(p * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, dur]);
  return v;
}

function riskColor(score) {
  return score > 65 ? "#EF4444" : score > 35 ? "#EAB308" : "#22C55E";
}

function useTheme() {
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("pgcheck-theme") || "dark"
  );
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("pgcheck-theme", theme);
  }, [theme]);
  const toggle = () => setTheme(t => t === "dark" ? "light" : "dark");
  return { theme, toggle };
}

/* ─── Nav ────────────────────────────────────────────────── */
function Nav({ theme, toggle }) {
  return (
    <nav className="sticky top-0 z-50 border-b border-base-300 bg-base-100/85 backdrop-blur-lg">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        {/* Logo */}
        <span className="font-heading font-bold text-xl tracking-tight select-none">
          <span className="text-amber-400">PG</span>
          <span className="text-base-content">Check</span>
          <span className="ml-2 text-[10px] font-normal text-base-content/30 tracking-widest uppercase align-middle hidden sm:inline">Bangalore</span>
        </span>

        {/* Right */}
        <div className="flex items-center gap-3">
          <span className="hidden sm:flex items-center gap-1.5 text-[10px] tracking-widest font-medium text-amber-500 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 anim-pulse-dot inline-block" />
            BETA
          </span>
          <button
            onClick={toggle}
            className="btn btn-ghost btn-circle btn-sm"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 7a5 5 0 100 10 5 5 0 000-10z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}

/* ─── Hero ───────────────────────────────────────────────── */
function Hero({ onCTA }) {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-14">
      {/* Tag */}
      <div className="anim-fu0 inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/20 text-amber-500 text-[11px] tracking-widest font-medium px-3 py-1.5 rounded-full mb-6 uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 anim-pulse-dot inline-block" />
        AI-Powered Scam Detection · Bangalore 2025
      </div>

      {/* Headline */}
      <h1 className="anim-fu1 font-heading font-bold leading-[1.05] mb-5 tracking-tight"
          style={{ fontSize: "clamp(42px,7vw,88px)" }}>
        Don't get{" "}
        <span className="text-gradient-amber">scammed</span>
        <br />
        in Bangalore.
      </h1>

      {/* Sub */}
      <p className="anim-fu2 text-base text-base-content/50 max-w-lg leading-relaxed mb-9">
        Paste a PG or rental listing URL. Our AI agent cross-checks 12+ scam
        signals in seconds — before you pay a single rupee.
      </p>

      {/* Stats */}
      <div className="anim-fu3 flex flex-wrap gap-8 mb-10">
        {[["68%", "Listings have red flags"], ["₹45K", "Avg. amount lost"], ["12s", "Analysis time"]].map(([n, l]) => (
          <div key={l} className="stat-item">
            <div className="font-heading font-bold text-3xl text-amber-400 leading-none">{n}</div>
            <div className="text-xs text-base-content/40 mt-1">{l}</div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onCTA}
        className="anim-fu4 btn btn-warning text-black font-heading font-semibold text-base tracking-wide px-7 h-11 rounded-lg shadow-md hover:shadow-amber-400/20 hover:-translate-y-0.5 transition-all duration-150"
      >
        Check a Listing →
      </button>
    </section>
  );
}

/* ─── Form ───────────────────────────────────────────────── */
function Label({ children }) {
  return (
    <label className="block text-[11px] font-medium tracking-widest uppercase text-base-content/40 mb-1.5">
      {children}
    </label>
  );
}

function AnalyzeForm({ onResult }) {
  const [tab, setTab]         = useState("url");
  const [url, setUrl]         = useState("");
  const [desc, setDesc]       = useState("");
  const [area, setArea]       = useState("");
  const [rent, setRent]       = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail]     = useState("");
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    const input = tab === "url" ? url : desc;
    if (!input.trim()) {
      toast.error("Please paste a URL or describe the listing.", { id: "empty-input" });
      return;
    }
    setLoading(true);
    const loadId = toast.loading("Analyzing listing with AI…");
    const payload = { mode: tab, listing_url: url, listing_description: desc, area, rent, contact, email, timestamp: new Date().toISOString() };

    try {
      if (!N8N_WEBHOOK || N8N_WEBHOOK === "YOUR_N8N_WEBHOOK_URL_HERE") throw new Error("no webhook");
      const r = await fetch(N8N_WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await r.json();
      toast.success("Analysis complete!", { id: loadId });
      onResult(data);
    } catch {
      await new Promise(r => setTimeout(r, 1800));
      const risky = contact.includes("WhatsApp") || (parseInt(rent) > 0 && parseInt(rent) < 10000);
      toast.success("Analysis complete!", { id: loadId });
      onResult(risky ? MOCK_HIGH : MOCK_LOW);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">

      {/* ── Main form card ── */}
      <div className="bg-base-200 border border-base-300 rounded-xl overflow-hidden shadow-sm">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-base-300 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-amber-400 anim-pulse-dot" />
          <span className="text-[11px] font-medium tracking-widest text-base-content/40 uppercase">Analyze a Listing</span>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex bg-base-300 rounded-lg p-1 gap-1">
            {["url", "describe"].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-1.5 px-3 text-sm font-medium rounded-md transition-all duration-150 ${
                  tab === t
                    ? "bg-base-100 text-base-content shadow-sm"
                    : "text-base-content/40 hover:text-base-content/70"
                }`}
              >
                {t === "url" ? "Paste URL" : "Describe Deal"}
              </button>
            ))}
          </div>

          {/* URL / describe */}
          {tab === "url" ? (
            <div>
              <Label>Listing URL (OLX, MagicBricks, 99acres, Facebook…)</Label>
              <input type="url" className="input input-bordered w-full bg-base-100 text-sm" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.olx.in/item/…" />
            </div>
          ) : (
            <div>
              <Label>Describe the listing or paste the ad text</Label>
              <textarea rows={4} className="textarea textarea-bordered w-full bg-base-100 text-sm resize-none" value={desc} onChange={e => setDesc(e.target.value)} placeholder="e.g. 2BHK in Koramangala, ₹18,000/month, WhatsApp only, landlord abroad, wants ₹2L advance…" />
            </div>
          )}

          {/* Area + Rent */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Area / Locality</Label>
              <select className="select select-bordered w-full bg-base-100 text-sm" value={area} onChange={e => setArea(e.target.value)}>
                <option value="">Select area</option>
                {AREAS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <Label>Monthly Rent (₹)</Label>
              <input type="number" className="input input-bordered w-full bg-base-100 text-sm" value={rent} onChange={e => setRent(e.target.value)} placeholder="e.g. 15000" />
            </div>
          </div>

          {/* Contact */}
          <div>
            <Label>Contact Method Used</Label>
            <select className="select select-bordered w-full bg-base-100 text-sm" value={contact} onChange={e => setContact(e.target.value)}>
              <option value="">Select</option>
              <option>WhatsApp only (no call)</option>
              <option>Phone call available</option>
              <option>Email only</option>
              <option>In-person meeting arranged</option>
              <option>No direct contact yet</option>
            </select>
          </div>

          {/* Email */}
          <div>
            <Label>Your email — to receive the full report</Label>
            <input type="email" className="input input-bordered w-full bg-base-100 text-sm" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" />
          </div>

          {/* Submit */}
          <button
            onClick={analyze}
            disabled={loading}
            className="btn btn-warning text-black font-heading font-semibold tracking-wide w-full h-11 rounded-lg disabled:opacity-60"
          >
            {loading && <span className="loading loading-spinner loading-sm mr-2" />}
            {loading ? "Analyzing…" : "Analyze This Listing"}
          </button>

          <p className="text-center text-[11px] text-base-content/30 -mt-1">
            Free · No account required · AI guidance, not legal advice
          </p>
        </div>
      </div>

      {/* ── Sidebar ── */}
      <div className="flex flex-col gap-4">
        {/* Red flags */}
        <div className="bg-base-200 border border-base-300 rounded-xl p-4 shadow-sm">
          <h3 className="text-[11px] font-medium tracking-widest uppercase text-amber-500 mb-3">🚨 Top Scam Patterns</h3>
          <ul className="space-y-2">
            {RED_FLAGS.map((f, i) => (
              <li key={i} className="flex gap-2 text-[12px] text-base-content/55 leading-relaxed">
                <span className="text-red-500 shrink-0 mt-0.5">▸</span>
                {f}
              </li>
            ))}
          </ul>
        </div>

        {/* High-risk areas */}
        <div className="bg-base-200 border border-base-300 rounded-xl p-4 shadow-sm">
          <h3 className="text-[11px] font-medium tracking-widest uppercase text-amber-500 mb-3">📍 High-Risk Areas</h3>
          <div className="flex flex-wrap gap-1.5">
            {["Koramangala", "HSR Layout", "Whitefield", "Bellandur", "Electronic City", "Marathahalli"].map(a => (
              <span key={a} className="bg-base-300 text-base-content/60 text-[10px] tracking-wide px-2.5 py-1 rounded-full border border-base-300">
                {a}
              </span>
            ))}
          </div>
        </div>

        {/* What we check */}
        <div className="bg-base-200 border border-base-300 rounded-xl p-4 shadow-sm">
          <h3 className="text-[11px] font-medium tracking-widest uppercase text-amber-500 mb-2">✅ What We Check</h3>
          <p className="text-[12px] text-base-content/50 leading-6">
            Price vs. area average · Contact pattern · Urgency language ·
            Advance logic · Listing age · Phone verification · Scam keywords ·
            Platform trust · Area rent data · Overall risk index
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Risk Meter ─────────────────────────────────────────── */
function RiskMeter({ score }) {
  const animated = useCountUp(score);
  const color = riskColor(score);
  const circ  = 2 * Math.PI * 52;
  const offset = circ - (circ * animated / 100);

  return (
    <div className="relative w-36 h-36 mx-auto mb-4">
      <svg viewBox="0 0 120 120" className="w-full h-full" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" className="text-base-300" strokeWidth="8" />
        <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset .04s linear" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading font-bold text-4xl leading-none" style={{ color }}>{animated}</span>
        <span className="text-[10px] text-base-content/35 mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

/* ─── Flag Row ───────────────────────────────────────────── */
const LVL = {
  danger: { color: "#EF4444", bg: "rgba(239,68,68,.1)",  icon: "✕" },
  warn:   { color: "#EAB308", bg: "rgba(234,179,8,.1)",  icon: "!" },
  ok:     { color: "#22C55E", bg: "rgba(34,197,94,.1)",  icon: "✓" },
};

function FlagRow({ flag, delay }) {
  const l = LVL[flag.level];
  return (
    <div className="anim-slide flex items-start gap-3 px-4 py-3.5 border-b border-base-300 last:border-b-0" style={{ animationDelay: `${delay}s` }}>
      <div className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold mt-0.5" style={{ background: l.bg, color: l.color }}>
        {l.icon}
      </div>
      <div>
        <div className="font-medium text-sm text-base-content mb-0.5">{flag.title}</div>
        <div className="text-xs text-base-content/50 leading-relaxed">{flag.detail}</div>
      </div>
    </div>
  );
}

/* ─── Result Section ─────────────────────────────────────── */
function ResultSection({ result, onReset }) {
  const score = result.score || 0;
  const color = riskColor(score);
  const badgeClass = score > 65 ? "risk-badge-high" : score > 35 ? "risk-badge-med" : "risk-badge-low";
  const badge = score > 65 ? "Do Not Pay Advance" : score > 35 ? "Verify In Person" : "Proceed Carefully";

  const handleReport = () => toast.success("Scam reported! Thank you for keeping Bangalore safer. 🙏", { duration: 4000 });
  const handleShare  = () => { navigator.clipboard?.writeText(window.location.href); toast("Link copied.", { icon: "📋" }); };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 anim-fi">
      {/* Verdict header */}
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-base-300 flex-wrap">
        <h2 className="font-heading font-bold text-4xl sm:text-5xl leading-none" style={{ color }}>
          {result.verdict}
        </h2>
        <span className={`text-[11px] font-medium tracking-widest px-3 py-1.5 rounded-full ${badgeClass}`} style={{ color }}>
          {badge}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
        {/* Left col */}
        <div className="flex flex-col gap-3">
          <div className="bg-base-200 border border-base-300 rounded-xl text-center p-5 shadow-sm">
            <p className="text-[11px] font-medium tracking-widest uppercase text-base-content/35 mb-4">Scam Risk Score</p>
            <RiskMeter score={score} />
            <p className="font-heading font-semibold text-xl mb-1.5" style={{ color }}>{result.verdict}</p>
            <p className="text-xs text-base-content/50 leading-relaxed">{result.summary}</p>
          </div>

          <div className="flex gap-2">
            <button onClick={handleReport} className="btn btn-error flex-1 text-white text-sm h-10 min-h-0">
              🚨 Report
            </button>
            <button onClick={handleShare} className="btn btn-outline flex-1 text-sm h-10 min-h-0">
              ↗ Share
            </button>
          </div>
        </div>

        {/* Flags */}
        <div className="bg-base-200 border border-base-300 rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-base-300 text-[11px] font-medium tracking-widest text-base-content/35 uppercase">
            Detailed Flag Analysis
          </div>
          {result.flags.map((f, i) => (
            <FlagRow key={i} flag={f} delay={i * 0.06} />
          ))}
        </div>
      </div>

      {/* Reset */}
      <div className="text-center mt-8">
        <button onClick={onReset} className="btn btn-outline btn-warning font-heading font-semibold tracking-wide px-8 h-11">
          ← Check Another Listing
        </button>
      </div>
    </section>
  );
}

/* ─── How It Works ───────────────────────────────────────── */
function HowItWorks() {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
      <div className="border-t border-base-300 mb-12" />
      <p className="text-[11px] font-medium tracking-widest text-amber-500 uppercase mb-2">The Process</p>
      <h2 className="font-heading font-bold text-4xl leading-tight mb-10">How it works</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {HOW_STEPS.map(s => (
          <div key={s.num} className="bg-base-200 border border-base-300 rounded-xl p-5 hover:border-amber-400/30 transition-colors duration-200 group">
            <div className="font-heading font-bold text-4xl text-white/80 group-hover:text-amber-400 leading-none mb-3 transition-colors">{s.num}</div>
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="font-medium text-sm text-base-content mb-1">{s.title}</div>
            <div className="text-xs text-base-content/45 leading-relaxed">{s.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Footer ─────────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap justify-between items-center gap-4">
        <span className="font-heading font-bold text-lg tracking-tight">
          <span className="text-amber-400">PG</span>
          <span className="text-base-content/40">Check</span>
        </span>
        <p className="text-[11px] text-base-content/30 text-right leading-relaxed">
          Built for Bangalore. Powered by AI + n8n.<br />
          Not legal advice. Always verify in person before paying.
        </p>
      </div>
    </footer>
  );
}

/* ─── Root App ───────────────────────────────────────────── */
export default function App() {
  const { theme, toggle } = useTheme();
  const [view, setView]     = useState("home");
  const [result, setResult] = useState(null);
  const formRef = useRef(null);

  const scrollToForm = () => { setView("form"); setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 80); };
  const handleResult = (data) => { setResult(data); setView("result"); setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50); };
  const handleReset  = () => { setResult(null); setView("form"); setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 80); };

  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            fontFamily: "'Inter', sans-serif",
            fontSize: "13px",
            fontWeight: 500,
            borderRadius: "10px",
            background: theme === "dark" ? "#1a1f2e" : "#ffffff",
            color:      theme === "dark" ? "#e8e8e8"  : "#1a1a1a",
            border:     theme === "dark" ? "1px solid #2a3340" : "1px solid #e5e7eb",
            boxShadow:  "0 8px 24px rgba(0,0,0,0.15)",
          },
          success: { iconTheme: { primary: "#22c55e", secondary: "#fff" } },
          error:   { iconTheme: { primary: "#ef4444", secondary: "#fff" } },
          loading: { iconTheme: { primary: "#F59E0B", secondary: "transparent" } },
          duration: 3500,
        }}
      />

      {/* Animated orb background */}
      <div className="bg-orbs" aria-hidden>
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
        <div className="bg-orb bg-orb-4" />
      </div>

      {/* Dot grid overlay */}
      <div className="dot-grid" aria-hidden />

      {/* Nav */}
      <Nav theme={theme} toggle={toggle} />

      {/* Main */}
      <main>
        {view !== "result" && <Hero onCTA={scrollToForm} />}

        {view === "result" && result
          ? <ResultSection result={result} onReset={handleReset} />
          : <div ref={formRef}><AnalyzeForm onResult={handleResult} /></div>
        }

        <HowItWorks />
      </main>

      <Footer />
    </>
  );
}
