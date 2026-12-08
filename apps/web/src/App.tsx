import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeCheck, Building2, CheckCircle2, Compass, Globe2, LandPlot, MapPin, Menu, ShieldCheck, SlidersHorizontal, WalletCards, X } from "lucide-react";
import { getListings, login, registerAccount } from "./lib/api";

function InstallButton() {
  const [prompt, setPrompt] = useState<any>(null);
  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setPrompt(event); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (!prompt) return null;
  return <button className="button button-quiet" onClick={async () => { await prompt.prompt(); setPrompt(null); }}>Install app</button>;
}

function Header() {
  const [open, setOpen] = useState(false);
  return <header className="header">
    <Link to="/" className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></Link>
    <nav className={open ? "nav nav-open" : "nav"}>
      <Link to="/properties">Explore properties</Link>
      <Link to="/how-it-works">How it works</Link>
      <Link to="/how-it-works">Our verification</Link>
      <Link to="/sell">List a property</Link>
    </nav>
    <div className="header-actions"><InstallButton /><Link className="button button-quiet desktop-only" to="/login">Sign in</Link><Link className="button button-primary" to="/register">Get started <ArrowRight size={16}/></Link></div>
    <button className="menu-button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
  </header>;
}

const demoCards = [
  { id:"d1", title:"Contemporary family residence", type:"RESIDENTIAL", place:"Kilimani, Nairobi", price:"KES 28.5M", size:"4 bedrooms · 3 bathrooms", image:"https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&q=85", note:"Illustrative preview" },
  { id:"d2", title:"Residential development plot", type:"LAND", place:"Ruiru, Kiambu", price:"KES 2.45M", size:"50 × 100 ft", image:"https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=900&q=85", note:"Illustrative preview" },
  { id:"d3", title:"Modern commercial building", type:"COMMERCIAL", place:"Westlands, Nairobi", price:"KES 64M", size:"Commercial property", image:"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900&q=85", note:"Illustrative preview" }
];

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&q=85";

function normalise(item: any) {
  const p = item.property;
  if (!p) return item; // demo card, already display-ready
  const size = [p.sizeValue ? Number(p.sizeValue).toLocaleString() : null, p.sizeUnit?.replace("_", " ")].filter(Boolean).join(" ");
  const rooms = p.bedrooms != null ? `${p.bedrooms} bed${p.bathrooms != null ? ` · ${p.bathrooms} bath` : ""}` : "";
  return {
    id: item.id,
    title: p.title,
    type: p.type,
    place: [p.location?.locality, p.location?.county].filter(Boolean).join(", "),
    price: `${item.currency ?? "KES"} ${Number(item.price).toLocaleString()}`,
    size: [rooms, size].filter(Boolean).join(" · ") || "Details on request",
    image: p.media?.find((m: any) => /^https?:\/\//.test(m.storageKey))?.storageKey ?? FALLBACK_IMAGE,
    note: item.note ?? "Listed"
  };
}

function PropertyCard({ item: raw }: { item: any }) {
  const item = normalise(raw);
  return <article className="property-card">
    <div className="property-image"><img src={item.image} alt={item.title ?? ""} loading="lazy"/><span className="image-tag">{item.note}</span><button className="save-button" aria-label="Save property">♡</button></div>
    <div className="property-content"><div className="eyebrow">{item.type}</div><h3>{item.title}</h3><p className="location"><MapPin size={14}/>{item.place}</p><div className="property-meta">{item.size}</div><div className="property-bottom"><strong>{item.price}</strong><Link to="/properties">View details <ArrowRight size={14}/></Link></div></div>
  </article>;
}

function Home() {
  const [items, setItems] = useState<any[]>(demoCards);
  const [loading, setLoading] = useState(true);
  useEffect(() => { getListings().then(data => { if (data.length) setItems(data); }).catch(() => undefined).finally(() => setLoading(false)); }, []);
  return <>
    <Header/>
    <section className="hero">
      <div className="hero-copy">
        <div className="pill"><span className="pulse"/> A clearer way to invest back home</div>
        <h1>Property decisions.<br/><span className="green">Grounded in trust.</span></h1>
        <p className="hero-lead">Discover land, homes and commercial property in Kenya. Explore transparent listings, independent verification workflows and transaction progress from wherever you are.</p>
        <div className="hero-actions"><Link to="/properties" className="button button-primary button-large">Explore properties <ArrowRight size={17}/></Link><Link to="/how-it-works" className="button button-outline button-large">How MaliLink works</Link></div>
        <div className="hero-proof"><div className="proof-avatars"><span>ML</span><span>KE</span><span>✓</span></div><p><strong>Trust is a process.</strong><br/>Not just a badge on a listing.</p></div>
      </div>
      <div className="hero-visual"><div className="hero-photo"><img src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200&q=90" alt="Modern residential property"/></div><div className="floating-card"><div className="float-icon"><ShieldCheck size={20}/></div><div><strong>Evidence-led property checks</strong><span>Professional review workflows</span></div><BadgeCheck className="green-icon"/></div><div className="hero-coordinate">01°17' S · 36°49' E <span>NAIROBI, KENYA</span></div></div>
    </section>
    <section className="trust-strip"><div><ShieldCheck/><span><strong>Independent checks</strong><small>Evidence and reviewer history</small></span></div><div><Globe2/><span><strong>Built for anywhere</strong><small>Kenya-first, globally accessible</small></span></div><div><WalletCards/><span><strong>Clear transaction steps</strong><small>Partner-led payment coordination</small></span></div><div><MapPin/><span><strong>Location clarity</strong><small>Property details and maps</small></span></div></section>
    <section className="section" id="properties"><div className="section-heading"><div><div className="eyebrow">CURATED DISCOVERY</div><h2>Find a place to <span className="green">build your future.</span></h2><p>Explore property opportunities across Kenya, with the information you need to take the next step.</p></div><Link to="/properties" className="text-link">Explore all properties <ArrowRight size={16}/></Link></div><div className="property-grid">{items.slice(0,3).map(item => <PropertyCard key={item.id} item={item}/>)}</div>{loading && <p className="muted">Loading current listings…</p>}</section>
    <section className="feature-section" id="trust"><div className="feature-copy"><div className="eyebrow">THE MALILINK DIFFERENCE</div><h2>Confidence comes from <span className="green">what can be checked.</span></h2><p>A polished listing is not proof of ownership. MaliLink is designed to separate seller-provided information from evidence reviewed by qualified independent professionals.</p><ul className="check-list"><li><CheckCircle2/> Seller identity and authority checks</li><li><CheckCircle2/> Document and registry-search evidence</li><li><CheckCircle2/> Independent inspection and survey workflows</li><li><CheckCircle2/> Dated reports with outstanding matters disclosed</li></ul><Link to="/how-it-works" className="button button-primary">Understand verification <ArrowRight size={16}/></Link></div><div className="verification-panel"><div className="panel-top"><span>VERIFICATION WORKFLOW</span><span className="status-dot">PROCESS</span></div><div className="verify-row"><span className="verify-icon"><CheckCircle2/></span><div><strong>Identity and seller authority</strong><small>Evidence submitted for review</small></div><span className="step-label">01</span></div><div className="verify-row"><span className="verify-icon"><LandPlot/></span><div><strong>Property and registry checks</strong><small>Official search evidence recorded</small></div><span className="step-label">02</span></div><div className="verify-row"><span className="verify-icon"><Compass/></span><div><strong>Independent site inspection</strong><small>Professional findings documented</small></div><span className="step-label">03</span></div><div className="verify-row"><span className="verify-icon"><ShieldCheck/></span><div><strong>Authorized review</strong><small>Decision, date and evidence trail</small></div><span className="step-label">04</span></div><p className="disclaimer">Verification status describes checks completed. It is not a guarantee against future disputes.</p></div></section>
    <section className="cta-section" id="how-it-works"><div><div className="eyebrow">YOUR NEXT MOVE</div><h2>Start with the facts.<br/><span className="green">Move with confidence.</span></h2><p>Whether you are buying locally or investing from abroad, your property journey should be clear at every step.</p></div><Link to="/register" className="button button-primary button-large">Create your MaliLink account <ArrowRight size={17}/></Link></section>
    <Footer/>
  </>;
}

function Footer() { return <footer className="footer"><div className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></div><p>Property investment, without borders.</p><div className="footer-links"><Link to="/properties">Explore</Link><Link to="/how-it-works">How it works</Link><Link to="/register">Create account</Link><a href="mailto:hello@malilink.example">Contact</a></div><small>© {new Date().getFullYear()} MaliLink. Property information must be independently verified before purchase.</small></footer>; }

function Properties() {
  const [listings, setListings] = useState<any[]>([]);
  const [type, setType] = useState("ALL");
  const [search, setSearch] = useState("");
  useEffect(() => { getListings().then(setListings).catch(() => setListings(demoCards)); }, []);
  const shown = (listings.length ? listings : demoCards).filter(item => {
    const n = normalise(item);
    const itemType = n.type;
    const title = n.title ?? "";
    return (type === "ALL" || type === itemType) && title.toLowerCase().includes(search.toLowerCase());
  });
  return <><Header/><main className="page-main"><div className="eyebrow">PROPERTY MARKETPLACE</div><h1>Explore property in <span className="green">Kenya.</span></h1><p className="page-lead">Search land, residential and commercial opportunities.</p><div className="filter-bar"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search property title…"/><select value={type} onChange={e=>setType(e.target.value)}><option value="ALL">All categories</option><option value="LAND">Land</option><option value="RESIDENTIAL">Residential</option><option value="COMMERCIAL">Commercial</option></select><SlidersHorizontal/></div><div className="property-grid">{shown.map(item=><PropertyCard key={item.id} item={item}/>)}</div>{shown.length===0 && <div className="empty-state">No matching properties yet. Try another search.</div>}</main><Footer/></>;
}

function Auth({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState(""); const [busy,setBusy]=useState(false); const navigate=useNavigate();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      if (mode === "register") await registerAccount({ fullName:String(form.get("name")), email:String(form.get("email")), password:String(form.get("password")), accountType:String(form.get("accountType")) === "SELLER" ? "SELLER" : "BUYER" });
      else { const data = await login({ email:String(form.get("email")), password:String(form.get("password")) }); sessionStorage.setItem("malilink_access_token", data.token); }
      navigate(mode === "register" ? "/login" : "/");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); } finally { setBusy(false); }
  };
  return <div className="auth-layout"><Link to="/" className="back-link">← Back to MaliLink</Link><div className="auth-card"><div className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></div><div className="eyebrow">{mode==="login"?"WELCOME BACK":"START YOUR JOURNEY"}</div><h1>{mode==="login"?"Sign in to your account":"Create your account"}</h1><p>{mode==="login"?"Continue your property journey.":"Discover property with more clarity and confidence."}</p><form onSubmit={submit}>{mode==="register"&&<label>Full name<input name="name" required minLength={2} autoComplete="name"/></label>}{mode==="register"&&<label>I want to<select name="accountType" defaultValue={new URLSearchParams(window.location.search).get("role")==="seller"?"SELLER":"BUYER"}><option value="BUYER">Buy or invest in property</option><option value="SELLER">List a property</option></select></label>}<label>Email address<input type="email" name="email" required autoComplete="email"/></label><label>Password<input type="password" name="password" required minLength={12} maxLength={72} autoComplete={mode==="login"?"current-password":"new-password"}/><small>Use at least 12 characters.</small></label>{error&&<div className="form-error">{error}</div>}<button className="button button-primary full" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"} <ArrowRight size={16}/></button></form><p className="auth-switch">{mode==="login"?"New to MaliLink?":"Already have an account?"} <Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create an account":"Sign in"}</Link></p><small className="legal-note">By continuing, you agree to the applicable terms and privacy notice. Production identity verification requires configured providers.</small></div></div>;
}

function HowItWorks() {
  return <><Header/><main className="page-main"><div className="eyebrow">A CLEARER PROPERTY JOURNEY</div><h1>From discovery to <span className="green">due diligence.</span></h1><p className="page-lead">MaliLink coordinates the steps. Qualified professionals and authorized partners perform the services that require them.</p><div className="steps-grid">{[["01","Discover","Explore property details, location, pricing and seller information."],["02","Review","Understand which details are seller-provided and which checks have independent evidence."],["03","Inspect","Request qualified professionals to carry out due diligence and site inspections."],["04","Agree","Negotiate an offer and have the sale agreement reviewed by an advocate."],["05","Transact","Use approved financial partners and independently administered custody arrangements."],["06","Track","Follow legal, payment and registration milestones in one place."]].map(s=><div className="step-card" key={s[0]}><span>{s[0]}</span><h3>{s[1]}</h3><p>{s[2]}</p></div>)}</div><div className="notice"><ShieldCheck/><p><strong>Important:</strong> MaliLink is a coordination platform. A listing or verification label is not a title guarantee, legal opinion or substitute for independent due diligence.</p></div></main><Footer/></>;
}

function Sell() {
  return <><Header/><main className="page-main narrow"><div className="eyebrow">FOR PROPERTY OWNERS</div><h1>List with <span className="green">clarity.</span></h1><p className="page-lead">Create a seller account to submit land, residential or commercial property. Listings enter review before publication.</p><div className="notice"><Building2/><p>Seller onboarding and property submission are available through the authenticated API foundation. The guided listing form and document vault are part of the next implementation increment.</p></div><Link to="/register?role=seller" className="button button-primary">Create seller account <ArrowRight size={16}/></Link></main><Footer/></>;
}

export default function App() {
  return <Routes><Route path="/" element={<Home/>}/><Route path="/properties" element={<Properties/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/how-it-works" element={<HowItWorks/>}/><Route path="/sell" element={<Sell/>}/><Route path="*" element={<Home/>}/></Routes>;
}
