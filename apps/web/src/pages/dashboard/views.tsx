import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, Clock3, Plus, Search, ShieldCheck, Users, XCircle } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { createListing, getAdminStats, getListings, getMyListings, getMyStats, getReviewQueue, reviewListing, type Listing, type NewListing, type Stats } from "../../lib/api";
import { IMAGES, ListBlock, ListingsTable, StatCard, Tabs, money, thumb, useDebounced, usePaged, label } from "./parts";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function useStats(loader: () => Promise<Stats>, deps: unknown[] = []) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => { let live = true; loader().then(s => live && setStats(s)).catch(() => undefined); return () => { live = false; }; }, [tick, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { stats, refresh: () => setTick(t => t + 1) };
}

function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return <div className="dx-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{action}</div>;
}

/* ---------- Overview ---------- */
export function Overview() {
  const { user } = useAuth();
  if (!user) return null;
  const first = user.fullName.split(" ")[0];
  if (user.roles.includes("ADMIN")) return <AdminOverview first={first}/>;
  if (user.roles.includes("SELLER")) return <SellerOverview first={first}/>;
  return <BuyerOverview first={first}/>;
}

function SellerOverview({ first }: { first: string }) {
  const { stats } = useStats(getMyStats);
  const recent = usePaged(page => getMyListings({ page, limit: 5 }), []);
  return <>
    <PageHead title={`${greeting()}, ${first}`} sub="Here is where your listings stand." action={<Link to="/dashboard/new" className="button button-primary"><Plus size={17}/> New listing</Link>}/>
    <div className="dx-stats">
      <StatCard icon={<Building2/>} label="Total listings" value={stats?.total ?? "–"}/>
      <StatCard icon={<CheckCircle2/>} label="Published" value={stats?.PUBLISHED ?? "–"} tone="ok"/>
      <StatCard icon={<Clock3/>} label="Pending review" value={stats?.PENDING_REVIEW ?? "–"} tone="warn"/>
      <StatCard icon={<XCircle/>} label="Rejected" value={stats?.REJECTED ?? "–"} tone="bad"/>
    </div>
    <section className="dx-card"><div className="dx-card-head"><h2>Recent listings</h2><Link to="/dashboard/listings" className="green">View all</Link></div>
      <ListBlock loading={recent.loading} error={recent.error} info={null} onPage={() => undefined}>
        <ListingsTable rows={recent.rows} empty="You have not submitted any listings yet. Create your first one."/>
      </ListBlock></section>
    <div className="notice"><ShieldCheck/><p>New listings are reviewed by our team before they appear on the public marketplace.</p></div>
  </>;
}

function AdminOverview({ first }: { first: string }) {
  const { stats, refresh } = useStats(getAdminStats);
  const [busyId, setBusyId] = useState(""); const [err, setErr] = useState("");
  const queue = usePaged(page => getReviewQueue({ page, limit: 5, status: "PENDING_REVIEW" }), []);
  const decide = async (id: string, d: "PUBLISH" | "REJECT") => {
    setBusyId(id); setErr("");
    try { await reviewListing(id, d); } catch (e) { setErr(errText(e)); } finally { setBusyId(""); queue.reload(); refresh(); }
  };
  return <>
    <PageHead title={`${greeting()}, ${first}`} sub="Verification and platform overview." action={<Link to="/dashboard/review" className="button button-primary">Open review queue</Link>}/>
    <div className="dx-stats">
      <StatCard icon={<Clock3/>} label="Awaiting review" value={stats?.PENDING_REVIEW ?? "–"} tone="warn" hint="Needs a decision"/>
      <StatCard icon={<CheckCircle2/>} label="Published" value={stats?.PUBLISHED ?? "–"} tone="ok"/>
      <StatCard icon={<XCircle/>} label="Rejected" value={stats?.REJECTED ?? "–"} tone="bad"/>
      <StatCard icon={<Users/>} label="Registered users" value={stats?.users ?? "–"}/>
    </div>
    <section className="dx-card"><div className="dx-card-head"><h2>Next to review</h2><Link to="/dashboard/review" className="green">View queue</Link></div>
      {err && <div className="form-error">{err}</div>}
      <ListBlock loading={queue.loading} error={queue.error} info={null} onPage={() => undefined}>
        <ListingsTable rows={queue.rows} admin busyId={busyId} onDecide={decide} empty="Nothing is waiting for review."/>
      </ListBlock></section>
  </>;
}

function BuyerOverview({ first }: { first: string }) {
  const [items, setItems] = useState<Listing[]>([]); const [total, setTotal] = useState<number | null>(null);
  useEffect(() => { getListings({ limit: 3 }).then(r => { setItems(r.data); setTotal(r.pagination.total); }).catch(() => undefined); }, []);
  return <>
    <PageHead title={`${greeting()}, ${first}`} sub="Discover verified property opportunities." action={<Link to="/properties" className="button button-primary">Explore properties</Link>}/>
    <div className="dx-stats dx-stats-3">
      <StatCard icon={<Building2/>} label="Live listings" value={total ?? "–"}/>
      <StatCard icon={<ShieldCheck/>} label="Verification" value="Reviewed" hint="Listings pass review before going live"/>
      <div className="dx-stat dx-cta"><div><strong>Want to sell?</strong><small>Create a seller account to list property.</small></div><Link to="/register?role=seller" className="button button-outline btn-sm">Sign up as seller</Link></div>
    </div>
    <section className="dx-card"><div className="dx-card-head"><h2>Newly listed</h2><Link to="/properties" className="green">See all</Link></div>
      {items.length === 0 ? <div className="dx-empty">No live listings yet. Check back soon.</div>
        : <div className="dx-cards">{items.map(l => <Link to={`/properties?q=${encodeURIComponent(l.property.title)}`} className="dx-mini" key={l.id}>
            <span className="dx-mini-img"><img src={thumb(l)} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = "hidden"; }}/></span><div><small>{label(l.property.type)}</small><strong>{l.property.title}</strong><span>{l.property.location.locality}, {l.property.location.county}</span><b>{money(l)}</b></div></Link>)}</div>}
    </section>
  </>;
}

/* ---------- My listings ---------- */
const MY_TABS = [{ key: "ALL", label: "All" }, { key: "PUBLISHED", label: "Published" }, { key: "PENDING_REVIEW", label: "Pending" }, { key: "REJECTED", label: "Rejected" }];

export function MyListings() {
  const [tab, setTab] = useState("ALL"); const [q, setQ] = useState(""); const search = useDebounced(q);
  const { stats } = useStats(getMyStats);
  const list = usePaged(page => getMyListings({ page, ...(tab !== "ALL" ? { status: tab } : {}), ...(search ? { search } : {}) }), [tab, search]);
  return <>
    <PageHead title="My listings" sub="Everything you have submitted." action={<Link to="/dashboard/new" className="button button-primary"><Plus size={17}/> New listing</Link>}/>
    <section className="dx-card">
      <div className="dx-toolbar"><Tabs tabs={MY_TABS} active={tab} counts={stats} onChange={setTab}/>
        <label className="dx-search"><Search size={17}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by title" aria-label="Search listings"/></label></div>
      <ListBlock loading={list.loading} error={list.error} info={list.info} onPage={list.setPage}>
        <ListingsTable rows={list.rows} empty={search || tab !== "ALL" ? "No listings match this filter." : "You have not submitted any listings yet."}/>
      </ListBlock>
    </section>
  </>;
}

/* ---------- Review queue (admin) ---------- */
const REVIEW_TABS = [{ key: "PENDING_REVIEW", label: "Pending" }, { key: "PUBLISHED", label: "Published" }, { key: "REJECTED", label: "Rejected" }, { key: "ALL", label: "All" }];

export function ReviewQueue() {
  const [tab, setTab] = useState("PENDING_REVIEW"); const [q, setQ] = useState(""); const search = useDebounced(q);
  const [busyId, setBusyId] = useState(""); const [err, setErr] = useState("");
  const { stats, refresh } = useStats(getAdminStats);
  const list = usePaged(page => getReviewQueue({ page, status: tab, ...(search ? { search } : {}) }), [tab, search]);
  const decide = async (id: string, d: "PUBLISH" | "REJECT") => {
    setBusyId(id); setErr("");
    try { await reviewListing(id, d); } catch (e) { setErr(errText(e)); } finally { setBusyId(""); list.reload(); refresh(); }
  };
  return <>
    <PageHead title="Review queue" sub="Verify listings before they go public."/>
    <section className="dx-card">
      <div className="dx-toolbar"><Tabs tabs={REVIEW_TABS} active={tab} counts={stats} onChange={setTab}/>
        <label className="dx-search"><Search size={17}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by title" aria-label="Search listings"/></label></div>
      {err && <div className="form-error">{err}</div>}
      <ListBlock loading={list.loading} error={list.error} info={list.info} onPage={list.setPage}>
        <ListingsTable rows={list.rows} admin busyId={busyId} onDecide={decide} empty="Nothing here."/>
      </ListBlock>
    </section>
  </>;
}

/* ---------- New listing ---------- */
export function NewListing() {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [created, setCreated] = useState("");
  const [formKey, setFormKey] = useState(0);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const num = (k: string) => { const v = text(k); return v === "" ? undefined : Number(v); };
    const payload: NewListing = { title: text("title"), description: text("description"), type: text("type") as NewListing["type"], county: text("county"), locality: text("locality"), price: Number(text("price")) };
    const sizeValue = num("sizeValue"), bedrooms = num("bedrooms"), bathrooms = num("bathrooms"), sizeUnit = text("sizeUnit");
    if (sizeValue !== undefined) payload.sizeValue = sizeValue;
    if (sizeUnit) payload.sizeUnit = sizeUnit;
    if (bedrooms !== undefined) payload.bedrooms = bedrooms;
    if (bathrooms !== undefined) payload.bathrooms = bathrooms;
    setBusy(true); setError("");
    try { await createListing(payload); setCreated(payload.title); } catch (err) { setError(errText(err)); } finally { setBusy(false); }
  };
  if (created) return <>
    <PageHead title="Listing submitted"/>
    <section className="dx-card dx-done"><CheckCircle2 size={44}/><h2>“{created}” is in review</h2><p>It will appear on the marketplace once an admin approves it.</p>
      <div className="dx-row-btns"><Link to="/dashboard/listings" className="button button-primary">View my listings</Link><button className="button button-outline" onClick={() => { setCreated(""); setFormKey(k => k + 1); }}>Add another</button></div></section></>;
  return <>
    <PageHead title="New listing" sub="Provide accurate details. Our team verifies each listing."/>
    <form className="dx-card form-grid" key={formKey} onSubmit={submit}>
      <label className="span2">Title<input name="title" required minLength={5} maxLength={120} placeholder="e.g. Quarter-acre plot in Ruiru"/></label>
      <label>Category<select name="type" defaultValue="LAND"><option value="LAND">Land</option><option value="RESIDENTIAL">Residential</option><option value="COMMERCIAL">Commercial</option></select></label>
      <label>Price (KES)<input name="price" type="number" required min={1} step="any"/></label>
      <label>County<input name="county" required minLength={2} maxLength={80}/></label>
      <label>Locality<input name="locality" required minLength={2} maxLength={100}/></label>
      <label>Size<input name="sizeValue" type="number" min={0} step="any"/></label>
      <label>Unit<input name="sizeUnit" maxLength={30} placeholder="acres, sq_ft…"/></label>
      <label>Bedrooms<input name="bedrooms" type="number" min={0} max={50}/></label>
      <label>Bathrooms<input name="bathrooms" type="number" min={0} max={50}/></label>
      <label className="span2">Description<textarea name="description" required minLength={30} maxLength={5000} rows={5} placeholder="At least 30 characters. Describe the property and what documents are available."/></label>
      {error && <div className="form-error span2">{error}</div>}
      <button className="button button-primary span2" disabled={busy}>{busy ? "Submitting…" : "Submit for review"}</button>
    </form>
  </>;
}

export { IMAGES };
