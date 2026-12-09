import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { Footer, Header } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { useAuth } from "../lib/auth";
import { createListing, getMyListings, getReviewQueue, reviewListing, type Listing, type NewListing, type Pagination as PageInfo } from "../lib/api";

const money = (l: Listing) => `${l.currency} ${Number(l.price).toLocaleString()}`;
const label = (s: string) => s.replace(/_/g, " ").toLowerCase();
const Status = ({ value }: { value: string }) => <span className={`status status-${value.toLowerCase()}`}>{label(value)}</span>;

function useErr() {
  const [error, setError] = useState("");
  return { error, fail: (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong."), clear: () => setError("") };
}

function ListingForm({ onCreated }: { onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const { error, fail, clear } = useErr();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const num = (k: string) => { const v = String(f.get(k) ?? "").trim(); return v === "" ? undefined : Number(v); };
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const payload: NewListing = {
      title: text("title"), description: text("description"), type: text("type") as NewListing["type"],
      county: text("county"), locality: text("locality"), price: Number(text("price"))
    };
    const sizeValue = num("sizeValue"), bedrooms = num("bedrooms"), bathrooms = num("bathrooms"), sizeUnit = text("sizeUnit");
    if (sizeValue !== undefined) payload.sizeValue = sizeValue;
    if (sizeUnit) payload.sizeUnit = sizeUnit;
    if (bedrooms !== undefined) payload.bedrooms = bedrooms;
    if (bathrooms !== undefined) payload.bathrooms = bathrooms;
    setBusy(true); clear(); setDone("");
    try {
      await createListing(payload);
      form.reset();
      setDone("Listing submitted. It will appear publicly once an admin approves it.");
      onCreated();
    } catch (err) { fail(err); } finally { setBusy(false); }
  };
  return <form className="panel-card form-grid" onSubmit={submit}>
    <h2>Create a listing</h2>
    <label className="span2">Title<input name="title" required minLength={5} maxLength={120} placeholder="e.g. Quarter-acre plot in Ruiru"/></label>
    <label>Category<select name="type" defaultValue="LAND"><option value="LAND">Land</option><option value="RESIDENTIAL">Residential</option><option value="COMMERCIAL">Commercial</option></select></label>
    <label>Price (KES)<input name="price" type="number" required min={1} step="any"/></label>
    <label>County<input name="county" required minLength={2} maxLength={80}/></label>
    <label>Locality<input name="locality" required minLength={2} maxLength={100}/></label>
    <label>Size<input name="sizeValue" type="number" min={0} step="any"/></label>
    <label>Unit<input name="sizeUnit" maxLength={30} placeholder="sq_ft, acres…"/></label>
    <label>Bedrooms<input name="bedrooms" type="number" min={0} max={50}/></label>
    <label>Bathrooms<input name="bathrooms" type="number" min={0} max={50}/></label>
    <label className="span2">Description<textarea name="description" required minLength={30} maxLength={5000} rows={4} placeholder="At least 30 characters. Describe the property and what is verified."/></label>
    {error && <div className="form-error span2">{error}</div>}
    {done && <div className="form-ok span2">{done}</div>}
    <button className="button button-primary span2" disabled={busy}>{busy ? "Submitting…" : "Submit for review"}</button>
  </form>;
}

function MyListings({ refreshKey }: { refreshKey: number }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Listing[]>([]);
  const [info, setInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { error, fail, clear } = useErr();
  useEffect(() => { setPage(1); }, [refreshKey]);
  useEffect(() => {
    let live = true; setLoading(true); clear();
    getMyListings(page).then(r => { if (live) { setRows(r.data); setInfo(r.pagination); } }).catch(e => live && fail(e)).finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, refreshKey]);
  return <section className="panel-card">
    <h2>My listings</h2>
    {error && <div className="form-error">{error}</div>}
    {loading && <p className="muted">Loading…</p>}
    {!loading && !error && rows.length === 0 && <p className="muted">You have not submitted any listings yet.</p>}
    <ul className="row-list">{rows.map(l => <li key={l.id}><div><strong>{l.property.title}</strong><small>{l.property.location.locality}, {l.property.location.county} · {l.property.reference}</small></div><div className="row-end"><span>{money(l)}</span><Status value={l.status}/></div></li>)}</ul>
    {info && <Pagination info={info} onPage={setPage}/>}
  </section>;
}

function ReviewQueue() {
  const [status, setStatus] = useState("PENDING_REVIEW");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Listing[]>([]);
  const [info, setInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [tick, setTick] = useState(0);
  const { error, fail, clear } = useErr();
  useEffect(() => {
    let live = true; setLoading(true); clear();
    getReviewQueue(status, page).then(r => {
      if (!live) return;
      // Deciding the last item on a page leaves it empty: step back instead of showing nothing.
      if (r.data.length === 0 && page > 1) setPage(page - 1); else { setRows(r.data); setInfo(r.pagination); }
    }).catch(e => live && fail(e)).finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page, tick]);
  const decide = async (id: string, decision: "PUBLISH" | "REJECT") => {
    setBusyId(id); clear();
    try { await reviewListing(id, decision); setTick(t => t + 1); } catch (e) { fail(e); setTick(t => t + 1); } finally { setBusyId(""); }
  };
  return <section className="panel-card">
    <div className="panel-head"><h2>Review queue</h2>
      <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
        <option value="PENDING_REVIEW">Pending review</option><option value="PUBLISHED">Published</option><option value="REJECTED">Rejected</option>
      </select></div>
    {error && <div className="form-error">{error}</div>}
    {loading && <p className="muted">Loading…</p>}
    {!loading && !error && rows.length === 0 && <p className="muted">Nothing here.</p>}
    <ul className="row-list">{rows.map(l => <li key={l.id}>
      <div><strong>{l.property.title}</strong><small>{l.property.location.locality}, {l.property.location.county} · {money(l)} · by {l.seller?.fullName}</small><small>{l.property.description.slice(0, 140)}{l.property.description.length > 140 ? "…" : ""}</small></div>
      <div className="row-end">{l.status === "PENDING_REVIEW"
        ? <><button className="button button-primary btn-sm" disabled={busyId === l.id} onClick={() => decide(l.id, "PUBLISH")}><CheckCircle2 size={14}/> Publish</button>
            <button className="button button-outline btn-sm" disabled={busyId === l.id} onClick={() => decide(l.id, "REJECT")}><XCircle size={14}/> Reject</button></>
        : <Status value={l.status}/>}</div></li>)}</ul>
    {info && <Pagination info={info} onPage={setPage}/>}
  </section>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);
  if (!user) return null;
  const isSeller = user.roles.includes("SELLER") || user.roles.includes("ADMIN");
  const isAdmin = user.roles.includes("ADMIN");
  return <><Header/><main className="page-main">
    <div className="eyebrow">{isAdmin ? "ADMINISTRATION" : isSeller ? "SELLER WORKSPACE" : "YOUR ACCOUNT"}</div>
    <h1>Welcome, <span className="green">{user.fullName.split(" ")[0]}.</span></h1>
    <p className="page-lead">{user.email} · {user.roles.map(label).join(", ")}</p>
    {!isSeller && <div className="notice"><Building2/><p>Your account is set up to browse and evaluate property. To list property for sale, create a seller account from the <Link to="/register?role=seller" className="green">sign-up page</Link>.</p></div>}
    {isSeller && <div className="dash-grid"><ListingForm onCreated={refresh}/><MyListings refreshKey={refreshKey}/></div>}
    {isAdmin && <ReviewQueue key={refreshKey}/>}
    {!isSeller && <Link to="/properties" className="button button-primary">Explore properties</Link>}
    <div className="notice"><ShieldCheck/><p>Listings enter review before they are visible to the public.</p></div>
  </main><Footer/></>;
}
