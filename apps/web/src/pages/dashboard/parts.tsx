import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Pagination } from "../../components/Pagination";
import type { Listing, Pagination as PageInfo, Stats } from "../../lib/api";

export const IMAGES: Record<string, string> = {
  LAND: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=240&q=70",
  RESIDENTIAL: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=240&q=70",
  COMMERCIAL: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=240&q=70"
};
export const thumb = (l: Listing) => l.property.media?.find(m => /^https?:\/\//.test(m.storageKey))?.storageKey ?? IMAGES[l.property.type] ?? IMAGES.RESIDENTIAL;
export const money = (l: Listing) => `${l.currency} ${Number(l.price).toLocaleString()}`;
export const label = (s: string) => s.replace(/_/g, " ").toLowerCase();
export const shortDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

export const Status = ({ value }: { value: string }) => <span className={`status status-${value.toLowerCase()}`}>{label(value)}</span>;

export function StatCard({ icon, label: text, value, tone = "", hint }: { icon: ReactNode; label: string; value: number | string; tone?: string; hint?: string }) {
  return <div className={`dx-stat ${tone}`}><div className="dx-stat-icon">{icon}</div><div><span className="dx-stat-label">{text}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div></div>;
}

export function Tabs({ tabs, active, counts, onChange }: { tabs: { key: string; label: string }[]; active: string; counts?: Stats | null; onChange: (k: string) => void }) {
  return <div className="dx-tabs" role="tablist">{tabs.map(t =>
    <button key={t.key} role="tab" aria-selected={active === t.key} className={active === t.key ? "dx-tab dx-tab-on" : "dx-tab"} onClick={() => onChange(t.key)}>
      {t.label}{counts && <span>{t.key === "ALL" ? counts.total : counts[t.key] ?? 0}</span>}
    </button>)}</div>;
}

/** Fetches a paged list, steps back when a page empties, and exposes reload(). */
export function usePaged(fetcher: (page: number) => Promise<{ data: Listing[]; pagination: PageInfo }>, deps: unknown[]) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Listing[]>([]);
  const [info, setInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const fetchRef = useRef(fetcher); fetchRef.current = fetcher;
  const depKey = JSON.stringify(deps);
  useEffect(() => { setPage(1); }, [depKey]);
  useEffect(() => {
    let live = true; setLoading(true); setError("");
    fetchRef.current(page).then(r => {
      if (!live) return;
      if (r.data.length === 0 && page > 1) setPage(page - 1); else { setRows(r.data); setInfo(r.pagination); }
    }).catch(e => live && setError(e instanceof Error ? e.message : "Something went wrong.")).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [page, tick, depKey]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  return { page, setPage, rows, info, loading, error, reload };
}

export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function ListingsTable({ rows, admin, busyId, onDecide, empty }: {
  rows: Listing[]; admin?: boolean; busyId?: string; onDecide?: (id: string, d: "PUBLISH" | "REJECT") => void; empty: string;
}) {
  if (rows.length === 0) return <div className="dx-empty">{empty}</div>;
  return <div className="dx-table" role="table">
    <div className="dx-tr dx-th" role="row"><span>Property</span><span>Location</span><span>Price</span><span>Status</span><span>Listed</span><span className="dx-right">Actions</span></div>
    {rows.map(l => <div className="dx-tr" role="row" key={l.id}>
      <div className="dx-prop"><span className="dx-thumb"><img src={thumb(l)} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = "hidden"; }}/></span><div><strong title={l.property.title}>{l.property.title}</strong><small>{l.property.reference} · {label(l.property.type)}{admin && l.seller ? ` · ${l.seller.fullName}` : ""}</small></div></div>
      <span data-label="Location">{l.property.location.locality}, {l.property.location.county}</span>
      <strong data-label="Price">{money(l)}</strong>
      <span data-label="Status"><Status value={l.status}/></span>
      <span data-label="Listed" className="dx-muted">{shortDate(l.createdAt)}</span>
      <div className="dx-actions">
        {admin && l.status === "PENDING_REVIEW" && onDecide
          ? <><button className="button button-primary btn-sm" disabled={busyId === l.id} onClick={() => onDecide(l.id, "PUBLISH")}><CheckCircle2 size={15}/> Publish</button>
              <button className="button button-outline btn-sm" disabled={busyId === l.id} onClick={() => onDecide(l.id, "REJECT")}><XCircle size={15}/> Reject</button></>
          : l.status === "PUBLISHED"
            ? <Link className="button button-outline btn-sm" to={`/properties?q=${encodeURIComponent(l.property.title)}`}><ExternalLink size={15}/> View</Link>
            : <span className="dx-muted">{l.status === "PENDING_REVIEW" ? "Awaiting review" : "—"}</span>}
      </div>
    </div>)}
  </div>;
}

export function ListBlock({ loading, error, children, info, onPage }: { loading: boolean; error: string; children: ReactNode; info: PageInfo | null; onPage: (p: number) => void }) {
  return <>
    {error && <div className="form-error">{error}</div>}
    {loading && <p className="dx-muted dx-loading">Loading…</p>}
    {!error && children}
    {info && <Pagination info={info} onPage={onPage}/>}
  </>;
}
