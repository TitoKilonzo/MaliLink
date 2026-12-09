import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BadgeCheck, Building2, CheckCircle2, Compass, Globe2, LandPlot, MapPin, ShieldCheck, SlidersHorizontal, WalletCards } from "lucide-react";
import { getListings, registerAccount, type Pagination as PageInfo } from "./lib/api";
import { AuthProvider, useAuth } from "./lib/auth";
import { Footer, Header } from "./components/Layout";
import { Pagination } from "./components/Pagination";
import Dashboard from "./pages/Dashboard";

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
  useEffect(() => { getListings({ limit: 3 }).then(r => { if (r.data.length) setItems(r.data); }).catch(() => undefined).finally(() => setLoading(false)); }, []);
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

const PAGE_SIZE = 9;

function Properties() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const type = params.get("type") ?? "ALL";
  const q = params.get("q") ?? "";
  const [search, setSearch] = useState(q);
  const [rows, setRows] = useState<any[]>([]);
  const [info, setInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const update = (next: Record<string, string | number | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null || v === "" || v === "ALL" || v === 1) p.delete(k); else p.set(k, String(v)); }
    setParams(p, { replace: true });
  };

  // Debounce typing so each keystroke does not hit the API; any filter change returns to page 1.
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => update({ q: search.trim(), page: null }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    getListings({ page, limit: PAGE_SIZE, ...(type !== "ALL" ? { type } : {}), ...(q ? { search: q } : {}) })
      .then(r => { if (!live) return; setRows(r.data); setInfo(r.pagination); setOffline(false); if (r.data.length === 0 && r.pagination.pages >= 1 && page > r.pagination.pages) update({ page: r.pagination.pages }); })
      .catch(() => { if (live) { setOffline(true); setRows([]); setInfo(null); } })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, type, q]);

  const noFilters = type === "ALL" && !q;
  const showDemo = !loading && noFilters && (offline || (info !== null && info.total === 0));
  const shown = showDemo ? demoCards : rows;
  return <><Header/><main className="page-main"><div className="eyebrow">PROPERTY MARKETPLACE</div><h1>Explore property in <span className="green">Kenya.</span></h1><p className="page-lead">Search land, residential and commercial opportunities.</p>
    <div className="filter-bar"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search property title…" aria-label="Search properties"/><select value={type} onChange={e => update({ type: e.target.value, page: null })} aria-label="Category"><option value="ALL">All categories</option><option value="LAND">Land</option><option value="RESIDENTIAL">Residential</option><option value="COMMERCIAL">Commercial</option></select><SlidersHorizontal/></div>
    {showDemo && <div className="notice"><MapPin/><p>No live listings yet. These are illustrative previews.</p></div>}
    {loading && <p className="muted">Loading properties…</p>}
    <div className="property-grid">{shown.map(item => <PropertyCard key={item.id} item={item}/>)}</div>
    {!loading && !showDemo && shown.length === 0 && <div className="empty-state">No matching properties. Try another search.</div>}
    {!showDemo && info && <Pagination info={info} onPage={p => { update({ page: p }); window.scrollTo({ top: 0, behavior: "smooth" }); }}/>}
  </main><Footer/></>;
}

function Auth({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const navigate = useNavigate(); const location = useLocation();
  const { user, signIn } = useAuth();
  // Return to the page the user was sent here from, otherwise the dashboard.
  const from = (location.state as { from?: string } | null)?.from;
  const destination = from && from.startsWith("/") && !from.startsWith("//") ? from : "/dashboard";
  if (user) return <Navigate to={destination} replace />;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim(); const password = String(form.get("password"));
    try {
      if (mode === "register") {
        await registerAccount({ fullName: String(form.get("name")).trim(), email, password, accountType: String(form.get("accountType")) === "SELLER" ? "SELLER" : "BUYER" });
      }
      await signIn(email, password);
      navigate(destination, { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); setBusy(false); }
  };
  return <div className="auth-layout"><Link to="/" className="back-link">← Back to MaliLink</Link><div className="auth-card"><div className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></div><div className="eyebrow">{mode==="login"?"WELCOME BACK":"START YOUR JOURNEY"}</div><h1>{mode==="login"?"Sign in to your account":"Create your account"}</h1><p>{mode==="login"?"Continue your property journey.":"Discover property with more clarity and confidence."}</p>{from && mode==="login" && <div className="form-ok">Sign in to continue.</div>}<form onSubmit={submit}>{mode==="register"&&<label>Full name<input name="name" required minLength={2} autoComplete="name"/></label>}{mode==="register"&&<label>I want to<select name="accountType" defaultValue={new URLSearchParams(location.search).get("role")==="seller"?"SELLER":"BUYER"}><option value="BUYER">Buy or invest in property</option><option value="SELLER">List a property</option></select></label>}<label>Email address<input type="email" name="email" required autoComplete="email"/></label><label>Password<input type="password" name="password" required minLength={mode==="register"?12:1} maxLength={72} autoComplete={mode==="login"?"current-password":"new-password"}/>{mode==="register"&&<small>Use at least 12 characters.</small>}</label>{error&&<div className="form-error">{error}</div>}<button className="button button-primary full" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"} <ArrowRight size={16}/></button></form><p className="auth-switch">{mode==="login"?"New to MaliLink?":"Already have an account?"} <Link to={mode==="login"?"/register":"/login"} state={location.state}>{mode==="login"?"Create an account":"Sign in"}</Link></p><small className="legal-note">By continuing, you agree to the applicable terms and privacy notice. Production identity verification requires configured providers.</small></div></div>;
}

function RequireAuth({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="boot">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

function NotFound() {
  return <><Header/><main className="page-main narrow"><div className="eyebrow">404</div><h1>Page not <span className="green">found.</span></h1><p className="page-lead">That page does not exist.</p><Link to="/" className="button button-primary">Back to home</Link></main><Footer/></>;
}

function HowItWorks() {
  return <><Header/><main className="page-main"><div className="eyebrow">A CLEARER PROPERTY JOURNEY</div><h1>From discovery to <span className="green">due diligence.</span></h1><p className="page-lead">MaliLink coordinates the steps. Qualified professionals and authorized partners perform the services that require them.</p><div className="steps-grid">{[["01","Discover","Explore property details, location, pricing and seller information."],["02","Review","Understand which details are seller-provided and which checks have independent evidence."],["03","Inspect","Request qualified professionals to carry out due diligence and site inspections."],["04","Agree","Negotiate an offer and have the sale agreement reviewed by an advocate."],["05","Transact","Use approved financial partners and independently administered custody arrangements."],["06","Track","Follow legal, payment and registration milestones in one place."]].map(s=><div className="step-card" key={s[0]}><span>{s[0]}</span><h3>{s[1]}</h3><p>{s[2]}</p></div>)}</div><div className="notice"><ShieldCheck/><p><strong>Important:</strong> MaliLink is a coordination platform. A listing or verification label is not a title guarantee, legal opinion or substitute for independent due diligence.</p></div></main><Footer/></>;
}

function Sell() {
  return <><Header/><main className="page-main narrow"><div className="eyebrow">FOR PROPERTY OWNERS</div><h1>List with <span className="green">clarity.</span></h1><p className="page-lead">Create a seller account to submit land, residential or commercial property. Listings enter review before publication.</p><div className="notice"><Building2/><p>Seller onboarding and property submission are available through the authenticated API foundation. The guided listing form and document vault are part of the next implementation increment.</p></div><Link to="/register?role=seller" className="button button-primary">Create seller account <ArrowRight size={16}/></Link></main><Footer/></>;
}

export default function App() {
  return <AuthProvider><Routes><Route path="/" element={<Home/>}/><Route path="/properties" element={<Properties/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/dashboard/*" element={<RequireAuth><Dashboard/></RequireAuth>}/><Route path="/how-it-works" element={<HowItWorks/>}/><Route path="/sell" element={<Sell/>}/><Route path="*" element={<NotFound/>}/></Routes></AuthProvider>;
}
