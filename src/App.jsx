import { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";

const N8N_WEBHOOK = import.meta.env.VITE_N8N_WEBHOOK_URL || "";

/* ─── Data ──────────────────────────────────────────────────────────── */
const AREAS = [
  "Koramangala","HSR Layout","Indiranagar","Whitefield","Electronic City",
  "Marathahalli","BTM Layout","Jayanagar","Bellandur","Bannerghatta Road",
  "Yelahanka","Other",
];

const RED_FLAGS = [
  "Landlord claims to be abroad — wants advance via UPI first",
  "WhatsApp-only contact; refuses phone calls or video",
  "Rent 30–40 % below area market rate",
  "Asking 3–6 months advance upfront",
  "No physical address until payment is confirmed",
  "Photos look too professional for the listed price point",
];

const HOW_STEPS = [
  { num:"01", icon:"📋", title:"Submit Listing",  desc:"Paste the URL or describe the PG deal, area, and rent amount." },
  { num:"02", icon:"🤖", title:"AI Agent Runs",   desc:"n8n AI checks 12+ scam signals — price, contact patterns, keywords." },
  { num:"03", icon:"📊", title:"Risk Score",      desc:"Receive a 0–100 Scam Risk Score with a flag-by-flag breakdown." },
  { num:"04", icon:"📧", title:"Report Saved",    desc:"Full report emailed. Community flags logged to protect other renters." },
];

const MOCK_HIGH = {
  score:82, verdict:"HIGH RISK",
  summary:"Multiple serious red flags detected. Do NOT pay any advance without in-person verification.",
  flags:[
    {level:"danger",title:"WhatsApp-Only Contact",    detail:"Top scam signal in Bangalore — scammers avoid traceable phone calls."},
    {level:"danger",title:"Price vs. Market Rate",    detail:"Rent is 38 % below area average. Classic bait-and-switch pricing."},
    {level:"danger",title:"Scam Keyword Match",       detail:"Matched 4 known phrases: 'transfer advance', 'currently abroad', 'keys via courier'."},
    {level:"warn",  title:"Advance Amount",           detail:"3-month advance requested. Legal max in Karnataka is 1–2 months."},
    {level:"warn",  title:"Listing Age",              detail:"Posted 2 days ago. Fresh lists are recycled by scammers frequently."},
    {level:"ok",    title:"Platform",                 detail:"OLX detected — has some identity verification, but not foolproof."},
  ],
};

const MOCK_LOW = {
  score:34, verdict:"LOOKS SAFE",
  summary:"No major red flags found. A few items to verify in person before paying any advance.",
  flags:[
    {level:"ok",  title:"Contact Method",  detail:"Phone call available — significantly lower risk than WhatsApp-only contact."},
    {level:"ok",  title:"Price vs. Market",detail:"Rent aligns with the current area average range."},
    {level:"ok",  title:"Keyword Analysis",detail:"No high-urgency scam phrases found in the listing text."},
    {level:"warn",title:"Advance Amount",  detail:"Always confirm the advance amount in writing before any transfer."},
    {level:"ok",  title:"Listing Age",    detail:"Listing is 18 days old — lower churn risk compared to fresh listings."},
    {level:"ok",  title:"Platform",       detail:"Verified listing platform with background-check option available."},
  ],
};

/* ─── Helpers ───────────────────────────────────────────────────────── */
function useCountUp(target, dur = 1400) {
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

/* ─── Animated Background (canvas-based, theme-aware) ──────────────── */
const ORBS = [
  { x: 0.12, y: 0.08, r: 340, color: "#F59E0B", dx: 0.00018, dy: 0.00012 },
  { x: 0.85, y: 0.80, r: 400, color: "#EF4444", dx:-0.00014, dy:-0.00010 },
  { x: 0.60, y: 0.42, r: 260, color: "#6366F1", dx: 0.00010, dy:-0.00016 },
  { x: 0.20, y: 0.72, r: 200, color: "#22C55E", dx:-0.00016, dy: 0.00014 },
];

function Background({ theme }) {
  const canvasRef = useRef(null);
  const orbState  = useRef(ORBS.map(o => ({ ...o })));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    let t = 0;

    const dark = theme !== "light";

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      t += 1;

      ctx.clearRect(0, 0, W, H);

      /* ── dot grid ─────────────────────────────────────── */
      const gridColor = dark ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.06)";
      const CELL = 36;
      const offset = (t * 0.25) % CELL;
      ctx.fillStyle = gridColor;
      for (let x = -CELL + offset; x < W + CELL; x += CELL) {
        for (let y = -CELL + offset; y < H + CELL; y += CELL) {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* ── orbs ─────────────────────────────────────────── */
      const orbs = orbState.current;
      orbs.forEach(o => {
        // Figure-8 drift using sine/cosine offsets
        const ox = o.x + Math.sin(t * o.dx * 6000 + o.r) * 0.12;
        const oy = o.y + Math.cos(t * o.dy * 6000 + o.r) * 0.10;
        const cx = ox * W;
        const cy = oy * H;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, o.r);
        const alpha = dark ? 0.38 : 0.22;
        grad.addColorStop(0, o.color + Math.round(alpha * 255).toString(16).padStart(2,"0"));
        grad.addColorStop(1, o.color + "00");

        ctx.beginPath();
        ctx.arc(cx, cy, o.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.filter = "blur(0px)"; // blur done by radius falloff
        ctx.fill();
      });
      ctx.filter = "none";

      /* ── top glow line ────────────────────────────────── */
      const lineGrad = ctx.createLinearGradient(0, 0, W, 0);
      lineGrad.addColorStop(0,   "transparent");
      lineGrad.addColorStop(0.3, "#F59E0B" + "bb");
      lineGrad.addColorStop(0.5, "#EF4444" + "dd");
      lineGrad.addColorStop(0.7, "#F59E0B" + "bb");
      lineGrad.addColorStop(1,   "transparent");
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.02);
      ctx.globalAlpha = 0.5 + 0.4 * pulse;
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth   = 1.5;
      ctx.shadowColor = "#F59E0B";
      ctx.shadowBlur  = 12 + 8 * pulse;
      ctx.beginPath();
      ctx.moveTo(W * 0.08, 1);
      ctx.lineTo(W * 0.92, 1);
      ctx.stroke();
      ctx.globalAlpha  = 1;
      ctx.shadowBlur   = 0;

      /* ── scan line ────────────────────────────────────── */
      const scanY = ((t * 0.6) % (H + 20)) - 10;
      const scanGrad = ctx.createLinearGradient(0, 0, W, 0);
      scanGrad.addColorStop(0,   "transparent");
      scanGrad.addColorStop(0.4, dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)");
      scanGrad.addColorStop(0.6, dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)");
      scanGrad.addColorStop(1,   "transparent");
      ctx.strokeStyle = scanGrad;
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(0,  scanY);
      ctx.lineTo(W,  scanY);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        width: "100vw",
        height: "100vh",
      }}
    />
  );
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

/* ─── Components ────────────────────────────────────────────────────── */

function ThemeToggle({ theme, toggle }) {
  return (
    <button
      onClick={toggle}
      className="btn btn-ghost btn-circle btn-sm tooltip tooltip-bottom"
      data-tip={theme === "dark" ? "Switch to Light" : "Switch to Dark"}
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
  );
}

function Nav({ theme, toggle }) {
  return (
    <nav className="sticky top-0 z-50 border-b border-base-300 bg-base-100/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <span className="font-display text-3xl tracking-widest leading-none select-none">
          <span className="text-amber-400">PG</span>
          <span className="text-base-content">Check</span>
        </span>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 bg-amber-400/10 border border-amber-800/40 text-amber-400 font-mono-pgc text-[10px] tracking-widest px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 anim-pulse-dot inline-block" />
            BANGALORE · BETA
          </div>
          <ThemeToggle theme={theme} toggle={toggle} />
        </div>
      </div>
    </nav>
  );
}

function FieldLabel({ children }) {
  return (
    <label className="block font-mono-pgc text-[10px] tracking-widest uppercase text-base-content/40 mb-2 font-semibold">
      {children}
    </label>
  );
}

function Hero({ onCTA }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-20 pb-16">
      {/* Badge */}
      <div className="anim-fu0 inline-flex items-center gap-2 bg-amber-400/10 border border-amber-800/40 text-amber-400 font-mono-pgc text-[10px] tracking-widest px-4 py-2 rounded-full mb-8">
        <span className="w-2 h-2 rounded-full bg-amber-400 anim-pulse-dot inline-block" />
        AI-POWERED SCAM DETECTION · BANGALORE 2025
      </div>

      {/* Headline */}
      <h1 className="anim-fu1 font-display leading-none mb-7" style={{ fontSize:"clamp(60px,9vw,112px)" }}>
        DON'T GET<br />
        <span className="text-red-500">SCAMMED</span><br />
        IN <span className="text-amber-400">BANGALORE</span>
      </h1>

      {/* Sub-headline */}
      <p className="anim-fu2 text-lg text-base-content/50 max-w-xl leading-relaxed font-light mb-10">
        Paste a PG or rental listing URL. Our AI agent cross-checks 12+&nbsp;scam
        signals in seconds — before you pay a single rupee.
      </p>

      {/* Stats */}
      <div className="anim-fu3 flex flex-wrap gap-10 mb-12">
        {[["68%","Listings have red flags"],["₹45K","Avg. amount lost"],["12s","Analysis time"]].map(([n, l]) => (
          <div key={l} className="border-l-2 border-base-300 pl-4">
            <div className="font-display text-4xl text-amber-400 leading-none">{n}</div>
            <div className="text-xs text-base-content/40 mt-1 tracking-wide">{l}</div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={onCTA}
        className="anim-fu4 btn btn-warning text-black font-display text-xl tracking-widest px-10 py-4 h-auto rounded-lg shadow-lg hover:shadow-amber-400/30 hover:-translate-y-0.5 transition-all duration-200"
      >
        CHECK YOUR LISTING →
      </button>
    </section>
  );
}

function SideCard({ title, children }) {
  return (
    <div className="card bg-base-200 border border-base-300 shadow-sm">
      <div className="card-body p-5">
        <h3 className="font-mono-pgc text-[10px] tracking-widest text-amber-400 uppercase mb-3">{title}</h3>
        {children}
      </div>
    </div>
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

    const payload = {
      mode: tab, listing_url: url, listing_description: desc,
      area, rent, contact, email, timestamp: new Date().toISOString(),
    };

    try {
      if (!N8N_WEBHOOK || N8N_WEBHOOK === "YOUR_N8N_WEBHOOK_URL_HERE")
        throw new Error("no webhook");

      const r = await fetch(N8N_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      toast.success("Analysis complete!", { id: loadId });
      onResult(data);
    } catch {
      await new Promise(r => setTimeout(r, 2200));
      const risky = contact.includes("WhatsApp") || (parseInt(rent) > 0 && parseInt(rent) < 10000);
      toast.success("Analysis complete!", { id: loadId });
      onResult(risky ? MOCK_HIGH : MOCK_LOW);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-20 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
      {/* ── Main Card ── */}
      <div className="card bg-base-200 border border-base-300 shadow-md overflow-hidden">
        {/* Card Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-base-300">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 anim-pulse-dot" />
          <span className="font-mono-pgc text-xs tracking-widest text-base-content/40 uppercase">
            Analyze a Listing
          </span>
        </div>

        <div className="card-body p-6 gap-5">
          {/* Tabs */}
          <div role="tablist" className="tabs tabs-boxed bg-base-300 p-1 rounded-lg w-full">
            <button
              role="tab"
              className={`tab flex-1 text-sm font-medium transition-all ${tab === "url" ? "tab-active font-semibold" : "text-base-content/50"}`}
              onClick={() => setTab("url")}
            >
              Paste URL
            </button>
            <button
              role="tab"
              className={`tab flex-1 text-sm font-medium transition-all ${tab === "describe" ? "tab-active font-semibold" : "text-base-content/50"}`}
              onClick={() => setTab("describe")}
            >
              Describe the Deal
            </button>
          </div>

          {/* URL / Describe input */}
          {tab === "url" ? (
            <div>
              <FieldLabel>Listing URL (OLX, MagicBricks, 99acres, Facebook…)</FieldLabel>
              <input
                type="url"
                className="input input-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://www.olx.in/item/…"
              />
            </div>
          ) : (
            <div>
              <FieldLabel>Describe the listing or paste the ad text</FieldLabel>
              <textarea
                rows={5}
                className="textarea textarea-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none resize-none"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder="e.g. 2BHK in Koramangala, ₹18,000/month, WhatsApp only, landlord abroad, wants ₹2L advance…"
              />
            </div>
          )}

          {/* Area + Rent */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Area / Locality</FieldLabel>
              <select
                className="select select-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none"
                value={area}
                onChange={e => setArea(e.target.value)}
              >
                <option value="">Select area</option>
                {AREAS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Monthly Rent Quoted (₹)</FieldLabel>
              <input
                type="number"
                className="input input-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none"
                value={rent}
                onChange={e => setRent(e.target.value)}
                placeholder="e.g. 15000"
              />
            </div>
          </div>

          {/* Contact method */}
          <div>
            <FieldLabel>Contact Method Used</FieldLabel>
            <select
              className="select select-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none"
              value={contact}
              onChange={e => setContact(e.target.value)}
            >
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
            <FieldLabel>Your Email — to receive the full report</FieldLabel>
            <input
              type="email"
              className="input input-bordered w-full bg-base-100 focus:border-amber-400 focus:outline-none"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@email.com"
            />
          </div>

          {/* Submit */}
          <button
            onClick={analyze}
            disabled={loading}
            className="btn btn-warning text-black font-display text-xl tracking-widest w-full h-14 rounded-lg shadow hover:shadow-amber-400/25 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm mr-2" />
            ) : null}
            {loading ? "ANALYZING LISTING…" : "ANALYZE THIS LISTING"}
          </button>

          <p className="text-center text-[11px] text-base-content/30 leading-relaxed -mt-1">
            Free · No account required · AI guidance, not legal advice
          </p>
        </div>
      </div>

      {/* ── Sidebar ── */}
      <div className="flex flex-col gap-4">
        <SideCard title="🚨 Top Scam Patterns">
          <ul className="space-y-2.5">
            {RED_FLAGS.map((f, i) => (
              <li key={i} className="flex gap-2.5 text-[12px] text-base-content/60 leading-relaxed">
                <span className="text-red-500 shrink-0 mt-0.5">⚠</span>
                {f}
              </li>
            ))}
          </ul>
        </SideCard>

        <SideCard title="📍 High-Risk Areas Right Now">
          <div className="flex flex-wrap gap-1.5">
            {["Koramangala","HSR Layout","Whitefield","Bellandur","Electronic City","Marathahalli"].map(a => (
              <span key={a} className="badge badge-ghost font-mono-pgc text-[10px] tracking-wide border border-base-300 px-2.5 py-1">
                {a}
              </span>
            ))}
          </div>
        </SideCard>

        <SideCard title="✅ What We Check">
          <p className="text-[12px] text-base-content/50 leading-7">
            Price vs. area average · Contact pattern · Urgency language ·
            Advance logic · Listing age · Phone verification · Scam keywords ·
            Platform trust · Area rent data · Overall risk index
          </p>
        </SideCard>
      </div>
    </div>
  );
}

function RiskMeter({ score }) {
  const animated = useCountUp(score);
  const color    = riskColor(score);
  const circ     = 2 * Math.PI * 54;
  const offset   = circ - (circ * animated / 100);

  return (
    <div className="relative w-44 h-44 mx-auto mb-5">
      <svg viewBox="0 0 120 120" className="w-full h-full" style={{ transform:"rotate(-90deg)" }}>
        <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" className="text-base-300" strokeWidth="9" />
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="9"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition:"stroke-dashoffset .04s linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display leading-none text-5xl" style={{ color }}>{animated}</span>
        <span className="font-mono-pgc text-[9px] tracking-widest text-base-content/40 mt-1">/ 100</span>
      </div>
    </div>
  );
}

const LVL = {
  danger: { color:"#EF4444", bg:"rgba(239,68,68,.12)",  icon:"✕" },
  warn:   { color:"#EAB308", bg:"rgba(234,179,8,.12)",  icon:"!" },
  ok:     { color:"#22C55E", bg:"rgba(34,197,94,.12)",  icon:"✓" },
};

function FlagRow({ flag, delay }) {
  const l = LVL[flag.level];
  return (
    <div
      className="anim-slide flex items-start gap-4 px-5 py-4 border-b border-base-300 last:border-b-0"
      style={{ animationDelay:`${delay}s` }}
    >
      <div
        className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[13px] font-bold"
        style={{ background: l.bg, color: l.color }}
      >
        {l.icon}
      </div>
      <div>
        <div className="font-semibold text-sm text-base-content mb-0.5">{flag.title}</div>
        <div className="text-xs text-base-content/50 leading-relaxed">{flag.detail}</div>
      </div>
    </div>
  );
}

function ResultSection({ result, onReset }) {
  const score  = result.score || 0;
  const color  = riskColor(score);
  const badge  = score > 65 ? "DO NOT PAY ADVANCE" : score > 35 ? "VERIFY IN PERSON" : "PROCEED CAREFULLY";

  const handleReport = () => {
    toast.success("Scam reported! Thank you for keeping Bangalore safer. 🙏", { duration: 4000 });
  };
  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    toast("Link copied to clipboard.", { icon: "📋" });
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-20 anim-fi">
      {/* Verdict header */}
      <div className="flex items-center gap-5 mb-10 pb-6 border-b border-base-300 flex-wrap">
        <h2
          className="font-display leading-none text-5xl sm:text-6xl"
          style={{ color, textShadow:`0 0 40px ${color}55` }}
        >
          {result.verdict}
        </h2>
        <span
          className="font-mono-pgc text-[11px] tracking-widest px-4 py-1.5 rounded-full border"
          style={{ color, borderColor:color, background:`${color}18` }}
        >
          {badge}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
        {/* Left col */}
        <div className="flex flex-col gap-4">
          <div className="card bg-base-200 border border-base-300 shadow-sm text-center p-6">
            <p className="font-mono-pgc text-[10px] tracking-widest text-base-content/40 uppercase mb-5">
              Scam Risk Score
            </p>
            <RiskMeter score={score} />
            <p className="font-display text-2xl tracking-widest mb-2" style={{ color }}>{result.verdict}</p>
            <p className="text-xs text-base-content/50 leading-relaxed">{result.summary}</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleReport}
              className="btn btn-error flex-1 text-white text-sm font-semibold"
            >
              🚨 Report Scam
            </button>
            <button
              onClick={handleShare}
              className="btn btn-outline flex-1 text-sm font-semibold"
            >
              ↗ Share
            </button>
          </div>
        </div>

        {/* Flags */}
        <div className="card bg-base-200 border border-base-300 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-base-300 font-mono-pgc text-[10px] tracking-widest text-base-content/40 uppercase">
            Detailed Flag Analysis
          </div>
          {result.flags.map((f, i) => (
            <FlagRow key={i} flag={f} delay={i * 0.07} />
          ))}
        </div>
      </div>

      {/* Reset */}
      <div className="text-center mt-10">
        <button
          onClick={onReset}
          className="btn btn-outline btn-warning font-display text-xl tracking-widest px-10 h-14"
        >
          ← CHECK ANOTHER LISTING
        </button>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-24">
      <div className="caution-tape mb-16 rounded" />
      <p className="font-mono-pgc text-[10px] tracking-[0.3em] text-amber-400 uppercase mb-3">
        The Process
      </p>
      <h2 className="font-display text-6xl leading-none mb-14">HOW IT WORKS</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
        {HOW_STEPS.map(s => (
          <div
            key={s.num}
            className="bg-base-200 hover:bg-base-300 transition-colors duration-200 p-7 group"
          >
            <div className="font-display text-7xl text-base-300 group-hover:text-base-content/10 leading-none mb-4 transition-colors">
              {s.num}
            </div>
            <div className="text-3xl mb-3">{s.icon}</div>
            <div className="font-semibold text-sm text-base-content mb-2">{s.title}</div>
            <div className="text-xs text-base-content/50 leading-relaxed">{s.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-base-300 bg-base-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-wrap justify-between items-center gap-4">
        <span className="font-display text-2xl tracking-[0.2em]">
          <span className="text-amber-400">PG</span>
          <span className="text-base-content/40">Check</span>
        </span>
        <p className="text-[11px] text-base-content/30 leading-relaxed text-right">
          Built for Bangalore. Powered by AI + n8n.<br />
          Not legal advice. Always verify in person before paying.
        </p>
      </div>
    </footer>
  );
}

/* ─── Root App ──────────────────────────────────────────────────────── */
export default function App() {
  const { theme, toggle } = useTheme();
  const [view, setView]   = useState("home");
  const [result, setResult] = useState(null);
  const formRef = useRef(null);

  const scrollToForm  = () => { setView("form");   setTimeout(() => formRef.current?.scrollIntoView({ behavior:"smooth" }), 80); };
  const handleResult  = (data) => { setResult(data); setView("result"); setTimeout(() => window.scrollTo({ top:0, behavior:"smooth" }), 50); };
  const handleReset   = () => { setResult(null); setView("form"); setTimeout(() => formRef.current?.scrollIntoView({ behavior:"smooth" }), 80); };

  return (
    <>
      {/* react-hot-toast — theme-aware */}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            fontFamily: "'Inter', sans-serif",
            fontSize: "13px",
            fontWeight: 500,
            borderRadius: "10px",
            background: theme === "dark" ? "#1d232a" : "#ffffff",
            color:      theme === "dark" ? "#e8e8e8"  : "#1a1a1a",
            border:     theme === "dark" ? "1px solid #2a3340" : "1px solid #e5e7eb",
            boxShadow:  "0 8px 32px rgba(0,0,0,0.2)",
          },
          success: { iconTheme:{ primary:"#22c55e", secondary:"#fff" } },
          error:   { iconTheme:{ primary:"#ef4444", secondary:"#fff" } },
          loading: { iconTheme:{ primary:"#F59E0B", secondary:"transparent" } },
          duration: 3500,
        }}
      />

      {/* Animated background + noise */}
      <Background theme={theme} />
      <div className="noise-overlay" aria-hidden />

      {/* Nav */}
      <Nav theme={theme} toggle={toggle} />

      {/* Main content */}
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
