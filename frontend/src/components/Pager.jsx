import { ChevronLeft, ChevronRight } from "lucide-react";

// Previous / next paging for lists that return { pagination: { page, totalPages, total } }.
export default function Pager({ pagination, noun = "item", plural = `${noun}s`, onPage }) {
  if (!pagination) return null;
  const { page, totalPages, total } = pagination;
  return (
    <nav className="pager" aria-label="Pages">
      <span>{total} {total === 1 ? noun : plural} · page {page} of {totalPages}</span>
      <div>
        <button type="button" className="secondary-button compact" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} /> Previous
        </button>
        <button type="button" className="secondary-button compact" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
