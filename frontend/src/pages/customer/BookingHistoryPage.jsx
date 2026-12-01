import { useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import CustomerShell from "./CustomerShell";
import BookingHistoryList, { sortBookingsByActivity } from "../../components/BookingHistoryList";
import { useApiData } from "../../hooks/useApiData";
import { customerApi } from "../../services/api";

const FILTERS = [
  { id: "", label: "All" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];

// Every delivery-slot booking, filtered by the backend (GET /api/delivery/bookings?status=).
export default function BookingHistoryPage() {
  const [params, setParams] = useSearchParams();
  const status = FILTERS.some((f) => f.id === params.get("status")) ? params.get("status") : "";
  const { data, loading, error, reload } = useApiData(() => customerApi.listBookings({ status: status || undefined }), {
    key: status,
    initial: [],
  });
  const bookings = sortBookingsByActivity(data);

  return (
    <CustomerShell title="Booking history" subtitle="Delivery slots you've booked, changed or cancelled.">
      <div className="list-toolbar">
        <div className="filter-chips" role="tablist" aria-label="Show bookings">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              role="tab"
              aria-selected={f.id === status}
              className={`filter-chip${f.id === status ? " active" : ""}`}
              onClick={() => setParams(f.id ? { status: f.id } : {}, { replace: true })}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load your booking history. {error}</p>
            <button type="button" className="secondary-button compact" onClick={reload}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading…</p>
        ) : bookings.length === 0 ? (
          <p className="muted">
            {status ? "No bookings with this status." : "No delivery slots booked yet. Slots you book, change or cancel will appear here."}
          </p>
        ) : (
          <BookingHistoryList bookings={bookings} />
        )}
      </section>
    </CustomerShell>
  );
}
