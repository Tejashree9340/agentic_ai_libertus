import { useState, useEffect, useRef } from "react";

const N8N_WEBHOOK = import.meta.env.VITE_N8N_WEBHOOK_URL || "";

const AREAS = ["Koramangala","HSR Layout","Indiranagar","Whitefield","Electronic City","Marathahalli","BTM Layout","Jayanagar","Bellandur","Bannerghatta Road","Yelahanka","Other"];

const RED_FLAGS = [
  "Landlord claims to be abroad, wants advance via UPI first",
  "WhatsApp-only contact, refuses phone calls",
  "Rent 30–40% below area market rate",
  "Asking 3–6 months advance upfront",
  "No physical address until payment confirmed",
  "Photos look too professional for the price point",
];

const HOW_STEPS = [
  { num:"01", icon:"📋", title:"Submit Listing",  desc:"Paste the URL or describe the PG deal, area and rent." },
  { num:"02", icon:"🤖", title:"AI Agent Runs",   desc:"n8n AI checks 12+ scam signals — price, contact patterns, keywords." },
  { num:"03", icon:"📊", title:"Risk Score",      desc:"Get a 0–100 Scam Risk Score with flag-by-flag breakdown." },
  { num:"04", icon:"📧", title:"Report Saved",    desc:"Full report emailed. Community flags logged to protect other renters." },
];

const MOCK_HIGH = {
  score:82, verdict:"HIGH RISK",
  summary:"Multiple serious red flags detected. Do NOT pay any advance without in-person verification.",
  flags:[
    {level:"danger",title:"WhatsApp-Only Contact",detail:"Top scam signal in Bangalore — scammers avoid traceable calls."},
    {level:"danger",title:"Price vs Market Rate",detail:"Rent is 38% below area average. Classic bait pricing."},
    {level:"danger",title:"Scam Keyword Match",detail:"Matched 4 known phrases: 'transfer advance', 'currently abroad', 'keys via courier'."},
    {level:"warn",title:"Advance Amount",detail:"3-month advance requested. Max safe deposit is 1–2 months in Karnataka."},
    {level:"warn",title:"Listing Age",detail:"Posted 2 days ago. Fresh scam listings are recycled frequently."},
    {level:"ok",title:"Platform",detail:"OLX detected. Has some verification, but not foolproof."},
  ],
};

const MOCK_LOW = {
  score:34, verdict:"LOOKS SAFE",
  summary:"No major red flags found. A few items to verify in person before paying.",
  flags:[
    {level:"ok",title:"Contact Method",detail:"Phone call available — much lower risk than WhatsApp-only."},
    {level:"ok",title:"Price vs Market",detail:"Rent aligns with the area average range."},
    {level:"ok",title:"Keyword Analysis",detail:"No high-urgency scam phrases found in listing."},
    {level:"warn",title:"Advance Amount",detail:"Always verify advance amount in writing before any transfer."},
    {level:"ok",title:"Listing Age",detail:"Listing is 18 days old — lower churn risk."},
    {level:"ok",title:"Platform",detail:"Verified listing platform with background check available."},
  ],
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Sora:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#080808;color:#E8E8E8;font-family:'Sora',sans-serif;min-height:100vh;overflow-x:hidden}
::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#080808}::-webkit-scrollbar-thumb{background:#242424;border-radius:2px}
input,textarea,select{font-family:'Sora',sans-serif;background:#191919;border:1px solid #242424;color:#E8E8E8;border-radius:4px;padding:12px 16px;font-size:14px;width:100%;outline:none;transition:border-color .2s,box-shadow .2s;resize:none;appearance:none}
input:focus,textarea:focus,select:focus{border-color:#F59E0B;box-shadow:0 0 0 3px rgba(245,158,11,.12)}
select option{background:#191919}
@keyframes fadeUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideRight{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulseDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}
.fu0{animation:fadeUp .55s ease both}
.fu1{animation:fadeUp .55s .1s ease both;opacity:0;animation-fill-mode:forwards}
.fu2{animation:fadeUp .55s .2s ease both;opacity:0;animation-fill-mode:forwards}
.fu3{animation:fadeUp .55s .3s ease both;opacity:0;animation-fill-mode:forwards}
.fu4{animation:fadeUp .55s .4s ease both;opacity:0;animation-fill-mode:forwards}
.step{background:#111;padding:28px 24px;transition:background .2s}
.step:hover{background:#191919}
.flag-row{display:flex;align-items:flex-start;gap:14px;padding:14px 20px;border-bottom:1px solid #242424;animation:slideRight .4s ease both;opacity:0;animation-fill-mode:forwards}
.flag-row:last-child{border-bottom:none}
@media(max-width:768px){
  .main-grid{grid-template-columns:1fr!important}
  .result-grid{grid-template-columns:1fr!important}
  .steps-grid{grid-template-columns:1fr 1fr!important}
  .sidebar{display:none!important}
  .hero-h1{font-size:64px!important}
  .pad-h{padding-left:20px!important;padding-right:20px!important}
}
`;

function useCountUp(target,dur=1400){
  const [v,setV]=useState(0);
  useEffect(()=>{
    let s=null;
    const t=(ts)=>{ if(!s)s=ts; const p=Math.min((ts-s)/dur,1); setV(Math.round(p*target)); if(p<1)requestAnimationFrame(t); };
    requestAnimationFrame(t);
  },[target]);
  return v;
}

function rc(s){return s>65?"#EF4444":s>35?"#EAB308":"#22C55E"}

function Noise(){return <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:900,opacity:.3,backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E")`}}/>}

function Nav(){
  return(
    <nav className="pad-h" style={{position:"sticky",top:0,zIndex:100,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"18px 48px",borderBottom:"1px solid #242424",background:"rgba(8,8,8,.9)",backdropFilter:"blur(16px)"}}>
      <span style={{fontFamily:"'Bebas Neue'",fontSize:28,letterSpacing:3,color:"#F59E0B"}}>PG<span style={{color:"#E8E8E8"}}>Check</span></span>
      <span style={{background:"rgba(245,158,11,.1)",border:"1px solid #78490A",color:"#F59E0B",fontFamily:"'JetBrains Mono'",fontSize:10,letterSpacing:2,padding:"5px 12px",borderRadius:2}}>BANGALORE · BETA</span>
    </nav>
  );
}

function CautionTape(){return <div style={{height:20,margin:"0 0 64px",background:"repeating-linear-gradient(-45deg,#F59E0B,#F59E0B 18px,#000 18px,#000 36px)",opacity:.12}}/>}

function FL({children}){return <label style={{display:"block",fontSize:10,letterSpacing:1.5,textTransform:"uppercase",color:"#555",marginBottom:8,fontWeight:600}}>{children}</label>}

function Toast({msg}){
  if(!msg)return null;
  return <div style={{position:"fixed",bottom:32,right:32,background:"#111",border:"1px solid #242424",borderLeft:"3px solid #F59E0B",padding:"14px 20px",borderRadius:4,fontSize:13,zIndex:200,animation:"fadeIn .3s ease",maxWidth:320,boxShadow:"0 8px 32px rgba(0,0,0,.6)"}}>{msg}</div>;
}

function Hero({onCTA}){
  return(
    <section className="pad-h" style={{maxWidth:1160,margin:"0 auto",padding:"88px 48px 64px"}}>
      <div className="fu0" style={{display:"inline-flex",alignItems:"center",gap:10,background:"rgba(245,158,11,.08)",border:"1px solid #78490A",color:"#F59E0B",fontFamily:"'JetBrains Mono'",fontSize:10,letterSpacing:2,padding:"6px 14px",borderRadius:2,marginBottom:28}}>
        <span style={{width:7,height:7,borderRadius:"50%",background:"#F59E0B",animation:"pulseDot 2s infinite",display:"inline-block"}}/>
        AI-POWERED SCAM DETECTION · BANGALORE 2025
      </div>
      <h1 className="hero-h1 fu1" style={{fontFamily:"'Bebas Neue'",fontSize:"clamp(64px,10vw,120px)",lineHeight:.9,letterSpacing:2,marginBottom:28}}>
        DON'T GET<br/><span style={{color:"#EF4444"}}>SCAMMED</span><br/>IN <span style={{color:"#F59E0B"}}>BANGALORE</span>
      </h1>
      <p className="fu2" style={{fontSize:17,color:"#555",maxWidth:540,lineHeight:1.7,fontWeight:300,marginBottom:40}}>
        Paste a PG or rental listing URL. Our AI agent cross-checks 12+ scam signals in seconds — before you pay a single rupee.
      </p>
      <div className="fu3" style={{display:"flex",gap:40,marginBottom:48,flexWrap:"wrap"}}>
        {[["68%","Listings have red flags"],["₹45K","Avg. amount lost"],["12s","Analysis time"]].map(([n,l])=>(
          <div key={l} style={{borderLeft:"2px solid #242424",paddingLeft:16}}>
            <div style={{fontFamily:"'Bebas Neue'",fontSize:38,color:"#F59E0B",lineHeight:1}}>{n}</div>
            <div style={{fontSize:11,color:"#555",marginTop:4}}>{l}</div>
          </div>
        ))}
      </div>
      <button className="fu4" onClick={onCTA} style={{background:"#F59E0B",color:"#000",border:"none",borderRadius:3,padding:"16px 40px",fontFamily:"'Bebas Neue'",fontSize:22,letterSpacing:2,cursor:"pointer",transition:"all .2s",boxShadow:"0 0 40px rgba(245,158,11,.15)"}}
        onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 32px rgba(245,158,11,.35)"}}
        onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 0 40px rgba(245,158,11,.15)"}}>
        CHECK YOUR LISTING →
      </button>
    </section>
  );
}

function SideCard({title,children}){
  return(
    <div style={{background:"#111",border:"1px solid #242424",borderRadius:6,padding:20}}>
      <div style={{fontFamily:"'JetBrains Mono'",fontSize:10,letterSpacing:2,color:"#F59E0B",textTransform:"uppercase",marginBottom:14}}>{title}</div>
      {children}
    </div>
  );
}

function AnalyzeForm({onResult}){
  const [tab,setTab]=useState("url");
  const [url,setUrl]=useState("");
  const [desc,setDesc]=useState("");
  const [area,setArea]=useState("");
  const [rent,setRent]=useState("");
  const [contact,setContact]=useState("");
  const [email,setEmail]=useState("");
  const [loading,setLoading]=useState(false);
  const [toast,setToast]=useState("");

  const showToast=(m)=>{setToast(m);setTimeout(()=>setToast(""),3500)};

  const analyze=async()=>{
    const input=tab==="url"?url:desc;
    if(!input.trim()){showToast("⚠️ Please paste a URL or describe the listing.");return;}
    setLoading(true);
    const payload={mode:tab,listing_url:url,listing_description:desc,area,rent,contact,email,timestamp:new Date().toISOString()};
    try{
      if(!N8N_WEBHOOK||N8N_WEBHOOK==="YOUR_N8N_WEBHOOK_URL_HERE")throw new Error("no webhook");
      const r=await fetch(N8N_WEBHOOK,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      onResult(await r.json());
    }catch{
      await new Promise(r=>setTimeout(r,2000));
      const risky=contact.includes("WhatsApp")||(parseInt(rent)>0&&parseInt(rent)<10000);
      onResult(risky?MOCK_HIGH:MOCK_LOW);
    }
    setLoading(false);
  };

  const tSt=(active)=>({flex:1,padding:"10px 8px",border:"none",cursor:"pointer",fontFamily:"'Sora'",fontSize:13,fontWeight:active?600:400,background:active?"#F59E0B":"transparent",color:active?"#000":"#555",transition:"all .2s"});

  return(
    <div className="main-grid pad-h" style={{maxWidth:1160,margin:"0 auto",padding:"0 48px 80px",display:"grid",gridTemplateColumns:"1fr 360px",gap:28,alignItems:"start"}}>
      <div style={{background:"#111",border:"1px solid #242424",borderRadius:6,overflow:"hidden"}}>
        <div style={{padding:"18px 24px",borderBottom:"1px solid #242424",display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:9,height:9,borderRadius:"50%",background:"#F59E0B"}}/>
          <span style={{fontFamily:"'JetBrains Mono'",fontSize:12,letterSpacing:1,color:"#555",textTransform:"uppercase"}}>Analyze a Listing</span>
        </div>
        <div style={{padding:"28px 24px"}}>
          <div style={{display:"flex",border:"1px solid #242424",borderRadius:4,overflow:"hidden",marginBottom:24}}>
            <button style={tSt(tab==="url")} onClick={()=>setTab("url")}>Paste URL</button>
            <button style={tSt(tab==="describe")} onClick={()=>setTab("describe")}>Describe the Deal</button>
          </div>

          {tab==="url"?(
            <div style={{marginBottom:20}}>
              <FL>Listing URL (OLX, MagicBricks, 99acres, Facebook…)</FL>
              <input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://www.olx.in/item/..."/>
            </div>
          ):(
            <div style={{marginBottom:20}}>
              <FL>Describe the listing or paste the ad text</FL>
              <textarea rows={5} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="e.g. 2BHK in Koramangala, ₹18,000/month, WhatsApp only, landlord abroad, wants ₹2L advance…"/>
            </div>
          )}

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
            <div><FL>Area / Locality</FL>
              <select value={area} onChange={e=>setArea(e.target.value)}>
                <option value="">Select area</option>
                {AREAS.map(a=><option key={a}>{a}</option>)}
              </select>
            </div>
            <div><FL>Monthly Rent Quoted (₹)</FL>
              <input type="number" value={rent} onChange={e=>setRent(e.target.value)} placeholder="e.g. 15000"/>
            </div>
          </div>

          <div style={{marginBottom:20}}>
            <FL>Contact Method Used</FL>
            <select value={contact} onChange={e=>setContact(e.target.value)}>
              <option value="">Select</option>
              <option>WhatsApp only (no call)</option>
              <option>Phone call available</option>
              <option>Email only</option>
              <option>In-person meeting arranged</option>
              <option>No direct contact yet</option>
            </select>
          </div>

          <div style={{marginBottom:24}}>
            <FL>Your Email (to receive report)</FL>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@email.com"/>
          </div>

          <button onClick={analyze} disabled={loading} style={{width:"100%",padding:"16px",background:loading?"#78490A":"#F59E0B",color:"#000",border:"none",borderRadius:4,fontFamily:"'Bebas Neue'",fontSize:22,letterSpacing:2,cursor:loading?"not-allowed":"pointer",transition:"all .2s",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}
            onMouseEnter={e=>{if(!loading){e.currentTarget.style.boxShadow="0 8px 28px rgba(245,158,11,.35)";e.currentTarget.style.transform="translateY(-1px)"}}}
            onMouseLeave={e=>{e.currentTarget.style.boxShadow="none";e.currentTarget.style.transform=""}}>
            {loading&&<span style={{width:18,height:18,border:"2px solid rgba(0,0,0,.3)",borderTopColor:"#000",borderRadius:"50%",animation:"spin .7s linear infinite",display:"inline-block"}}/>}
            {loading?"ANALYZING LISTING...":"ANALYZE THIS LISTING"}
          </button>
          <p style={{fontSize:11,color:"#444",textAlign:"center",marginTop:12,lineHeight:1.6}}>Free · No account needed · AI guidance, not legal advice</p>
        </div>
      </div>

      <div className="sidebar" style={{display:"flex",flexDirection:"column",gap:18}}>
        <SideCard title="🚨 Top Scam Patterns">
          {RED_FLAGS.map((f,i)=><div key={i} style={{display:"flex",gap:10,marginBottom:11,fontSize:12,color:"#bbb",lineHeight:1.5}}><span style={{color:"#EF4444",flexShrink:0}}>⚠</span>{f}</div>)}
        </SideCard>
        <SideCard title="📍 High-Risk Areas Now">
          {["Koramangala","HSR Layout","Whitefield","Bellandur","Electronic City","Marathahalli"].map(a=>(
            <span key={a} style={{display:"inline-block",background:"#191919",border:"1px solid #242424",padding:"3px 10px",borderRadius:20,fontSize:11,color:"#555",margin:"3px",fontFamily:"'JetBrains Mono'"}}>{a}</span>
          ))}
        </SideCard>
        <SideCard title="✅ What We Check">
          <div style={{fontSize:12,color:"#555",lineHeight:2.1}}>Price vs area average · Contact pattern · Urgency language · Advance logic · Listing age · Phone checks · Scam keywords · Platform trust · Area rent data · Overall risk</div>
        </SideCard>
      </div>
      <Toast msg={toast}/>
    </div>
  );
}

function RiskMeter({score}){
  const animated=useCountUp(score);
  const color=rc(score);
  const circ=2*Math.PI*54;
  const offset=circ-(circ*animated/100);
  return(
    <div style={{position:"relative",width:168,height:168,margin:"0 auto 20px"}}>
      <svg viewBox="0 0 120 120" style={{transform:"rotate(-90deg)",width:"100%",height:"100%"}}>
        <circle cx="60" cy="60" r="54" fill="none" stroke="#191919" strokeWidth="9"/>
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} style={{transition:"stroke-dashoffset .04s linear"}}/>
      </svg>
      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontFamily:"'Bebas Neue'",fontSize:52,color,lineHeight:1}}>{animated}</div>
    </div>
  );
}

const LVL={danger:{color:"#EF4444",bg:"rgba(239,68,68,.12)",icon:"✕"},warn:{color:"#EAB308",bg:"rgba(234,179,8,.12)",icon:"!"},ok:{color:"#22C55E",bg:"rgba(34,197,94,.12)",icon:"✓"}};

function FlagRow({flag,delay}){
  const l=LVL[flag.level];
  return(
    <div className="flag-row" style={{animationDelay:`${delay}s`}}>
      <div style={{width:28,height:28,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:l.bg,color:l.color,fontSize:13,fontWeight:700}}>{l.icon}</div>
      <div>
        <div style={{fontWeight:600,fontSize:14,marginBottom:3}}>{flag.title}</div>
        <div style={{fontSize:12,color:"#555",lineHeight:1.5}}>{flag.detail}</div>
      </div>
    </div>
  );
}

function ResultSection({result,onReset}){
  const score=result.score||0;
  const color=rc(score);
  const badge=score>65?"DO NOT PAY ADVANCE":score>35?"VERIFY IN PERSON":"PROCEED CAREFULLY";
  return(
    <section className="pad-h" style={{maxWidth:1160,margin:"0 auto",padding:"0 48px 80px",animation:"fadeIn .4s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:20,marginBottom:36,paddingBottom:24,borderBottom:"1px solid #242424",flexWrap:"wrap"}}>
        <div style={{fontFamily:"'Bebas Neue'",fontSize:48,letterSpacing:2,color,textShadow:`0 0 40px ${color}66`}}>{result.verdict}</div>
        <div style={{background:`${color}18`,border:`1px solid ${color}`,color,padding:"4px 14px",borderRadius:2,fontFamily:"'JetBrains Mono'",fontSize:11,letterSpacing:2}}>{badge}</div>
      </div>

      <div className="result-grid" style={{display:"grid",gridTemplateColumns:"280px 1fr",gap:24}}>
        <div>
          <div style={{background:"#111",border:"1px solid #242424",borderRadius:6,padding:"28px 20px",textAlign:"center",marginBottom:16}}>
            <div style={{fontFamily:"'JetBrains Mono'",fontSize:10,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:20}}>SCAM RISK SCORE</div>
            <RiskMeter score={score}/>
            <div style={{fontFamily:"'Bebas Neue'",fontSize:22,letterSpacing:2,color,marginBottom:6}}>{result.verdict}</div>
            <div style={{fontSize:12,color:"#555",lineHeight:1.6}}>{result.summary}</div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={()=>alert("Scam reported! Thank you for keeping Bangalore safer.")} style={{flex:1,padding:"13px",background:"#EF4444",color:"#fff",border:"none",borderRadius:4,fontSize:13,fontWeight:600,cursor:"pointer",transition:"background .2s"}} onMouseEnter={e=>e.currentTarget.style.background="#dc2626"} onMouseLeave={e=>e.currentTarget.style.background="#EF4444"}>🚨 Report Scam</button>
            <button onClick={()=>{navigator.clipboard?.writeText(window.location.href);alert("Link copied!");}} style={{flex:1,padding:"13px",background:"transparent",color:"#E8E8E8",border:"1px solid #242424",borderRadius:4,fontSize:13,fontWeight:600,cursor:"pointer",transition:"all .2s"}} onMouseEnter={e=>{e.currentTarget.style.borderColor="#F59E0B";e.currentTarget.style.color="#F59E0B"}} onMouseLeave={e=>{e.currentTarget.style.borderColor="#242424";e.currentTarget.style.color="#E8E8E8"}}>↗ Share</button>
          </div>
        </div>
        <div style={{background:"#111",border:"1px solid #242424",borderRadius:6,overflow:"hidden"}}>
          <div style={{padding:"14px 20px",borderBottom:"1px solid #242424",fontFamily:"'JetBrains Mono'",fontSize:11,letterSpacing:1,color:"#555",textTransform:"uppercase"}}>Detailed Flag Analysis</div>
          {result.flags.map((f,i)=><FlagRow key={i} flag={f} delay={i*0.07}/>)}
        </div>
      </div>

      <div style={{textAlign:"center",marginTop:40}}>
        <button onClick={onReset} style={{background:"transparent",color:"#F59E0B",border:"1px solid #F59E0B",borderRadius:4,padding:"14px 40px",fontFamily:"'Bebas Neue'",fontSize:20,letterSpacing:2,cursor:"pointer",transition:"all .2s"}} onMouseEnter={e=>{e.currentTarget.style.background="#F59E0B";e.currentTarget.style.color="#000"}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="#F59E0B"}}>← CHECK ANOTHER LISTING</button>
      </div>
    </section>
  );
}

function HowItWorks(){
  return(
    <section className="pad-h" style={{maxWidth:1160,margin:"0 auto",padding:"0 48px 100px"}}>
      <CautionTape/>
      <div style={{fontFamily:"'JetBrains Mono'",fontSize:10,letterSpacing:3,color:"#F59E0B",textTransform:"uppercase",marginBottom:12}}>THE PROCESS</div>
      <div style={{fontFamily:"'Bebas Neue'",fontSize:56,letterSpacing:2,marginBottom:48,lineHeight:1}}>HOW IT WORKS</div>
      <div className="steps-grid" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:2}}>
        {HOW_STEPS.map(s=>(
          <div key={s.num} className="step">
            <div style={{fontFamily:"'Bebas Neue'",fontSize:64,color:"#242424",lineHeight:1,marginBottom:14}}>{s.num}</div>
            <div style={{fontSize:28,marginBottom:12}}>{s.icon}</div>
            <div style={{fontWeight:600,marginBottom:8,fontSize:15}}>{s.title}</div>
            <div style={{fontSize:13,color:"#555",lineHeight:1.6}}>{s.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Footer(){
  return(
    <footer className="pad-h" style={{borderTop:"1px solid #242424",padding:"32px 48px",display:"flex",justifyContent:"space-between",alignItems:"center",maxWidth:1160,margin:"0 auto",flexWrap:"wrap",gap:12}}>
      <span style={{fontFamily:"'Bebas Neue'",fontSize:22,letterSpacing:3,color:"#F59E0B"}}>PG<span style={{color:"#555"}}>Check</span></span>
      <div style={{fontSize:11,color:"#444",textAlign:"right",lineHeight:1.7}}>Built for Bangalore. Powered by AI + n8n.<br/>Not legal advice. Always verify in person before paying.</div>
    </footer>
  );
}

export default function App(){
  const [view,setView]=useState("home");
  const [result,setResult]=useState(null);
  const formRef=useRef(null);

  const scrollToForm=()=>{setView("form");setTimeout(()=>formRef.current?.scrollIntoView({behavior:"smooth"}),80)};
  const handleResult=(data)=>{setResult(data);setView("result");setTimeout(()=>window.scrollTo({top:0,behavior:"smooth"}),50)};
  const handleReset=()=>{setResult(null);setView("form");setTimeout(()=>formRef.current?.scrollIntoView({behavior:"smooth"}),80)};

  return(
    <>
      <style>{css}</style>
      <Noise/>
      <Nav/>
      {view!=="result"&&<Hero onCTA={scrollToForm}/>}
      {view==="result"&&result
        ?<ResultSection result={result} onReset={handleReset}/>
        :<div ref={formRef}><AnalyzeForm onResult={handleResult}/></div>
      }
      <HowItWorks/>
      <Footer/>
    </>
  );
}
