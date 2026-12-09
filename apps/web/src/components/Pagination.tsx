import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination as PageInfo } from "../lib/api";

function windowed(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, 2, pages - 1, pages, page - 1, page, page + 1]);
  const nums = [...set].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  nums.forEach((n, i) => { const prev = nums[i - 1]; if (prev !== undefined && n - prev > 1) out.push("…"); out.push(n); });
  return out;
}

export function Pagination({ info, onPage }: { info: PageInfo; onPage: (page: number) => void }) {
  if (info.pages <= 1) return info.total > 0 ? <p className="page-summary">Showing all {info.total} result{info.total === 1 ? "" : "s"}</p> : null;
  const from = (info.page - 1) * info.limit + 1;
  const to = Math.min(info.page * info.limit, info.total);
  return <nav className="pagination" aria-label="Pagination">
    <p className="page-summary">Showing {from}–{to} of {info.total}</p>
    <div className="page-buttons">
      <button className="page-btn" disabled={!info.hasPrev} onClick={() => onPage(info.page - 1)} aria-label="Previous page"><ChevronLeft size={16}/></button>
      {windowed(info.page, info.pages).map((n, i) => n === "…"
        ? <span className="page-gap" key={`gap${i}`}>…</span>
        : <button key={n} className={n === info.page ? "page-btn page-active" : "page-btn"} aria-current={n === info.page ? "page" : undefined} onClick={() => onPage(n)}>{n}</button>)}
      <button className="page-btn" disabled={!info.hasNext} onClick={() => onPage(info.page + 1)} aria-label="Next page"><ChevronRight size={16}/></button>
    </div>
  </nav>;
}
