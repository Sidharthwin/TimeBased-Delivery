import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarPlus, Lock, RefreshCw } from "lucide-react";
import AgencyShell from "./AgencyShell";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { addDays, formatSlotDate, formatTime, parseDateOnly, toDateInput } from "../../utils/format";
import { localToday, useAgencyContext } from "./agencyContext";

const STRIP_DAYS = 14;
const PRESETS = [
  { label: "Morning", startTime: "09:00", endTime: "12:00" },
  { label: "Afternoon", startTime: "12:00", endTime: "15:00" },
  { label: "Evening", startTime: "15:00", endTime: "18:00" },
  { label: "Night", startTime: "18:00", endTime: "21:00" },
];

export default function AgencySlots() {
  const { isAdmin } = useAgencyContext();
  const today = localToday();
  const [params, setParams] = useSearchParams();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : today;
  const slots = useApiData(() => agencyApi.listSlots({ date }), { key: date, initial: [] });
  const [notice, setNotice] = useState({ type: "", text: "" });
  const setDate = (value) => setParams(value && value !== today ? { date: value } : {}, { replace: true });
  const days = Array.from({ length: STRIP_DAYS }, (_, i) => toDateInput(addDays(parseDateOnly(today), i)));

  const totals = slots.data.reduce((sum, s) => ({ capacity: sum.capacity + (s.isActive ? s.capacity : 0), booked: sum.booked + s.booked }), { capacity: 0, booked: 0 });

  return (
    <AgencyShell
      title="Delivery slots"
      subtitle={isAdmin ? "Time windows customers can book, and how many deliveries each can take." : "Time windows customers can book. Only agency admins can change them."}
    >
      <div className="date-strip agency-date-strip" role="group" aria-label="Choose a day">
        {days.map((d) => (
          <button key={d} type="button" className={`date-chip${d === date ? " active" : ""}`} aria-pressed={d === date} onClick={() => setDate(d)}>
            <small>{d === today ? "Today" : formatSlotDate(d, { weekday: "short" })}</small>
            <strong>{formatSlotDate(d, { day: "numeric" })}</strong>
            <small>{formatSlotDate(d, { month: "short" })}</small>
          </button>
        ))}
        <label className="visually-hidden" htmlFor="slot-date">Other date</label>
        <input id="slot-date" className="date-other" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      <div className={isAdmin ? "slots-layout" : ""}>
        <section className="panel" aria-labelledby="slots-title">
          <div className="panel-header">
            <h2 id="slots-title">{formatSlotDate(date, { weekday: "long", day: "numeric", month: "long" })}</h2>
            {!slots.loading && slots.data.length > 0 && <span className="muted">{totals.booked} booked · {totals.capacity} open places</span>}
          </div>
          {slots.error ? (
            <div className="load-error" role="alert">
              <p>We couldn't load slots. {slots.error}</p>
              <button type="button" className="secondary-button compact" onClick={() => slots.reload()}><RefreshCw size={16} /> Try again</button>
            </div>
          ) : slots.loading ? (
            <p className="muted">Loading…</p>
          ) : slots.data.length === 0 ? (
            <p className="muted">No slots on this day.{isAdmin ? " Add one with the form." : ""}</p>
          ) : (
            <ul className="slot-admin-list">
              {slots.data.map((slot) => (
                <SlotRow
                  key={slot.id}
                  slot={slot}
                  editable={isAdmin && date >= today}
                  onDone={(type, text) => {
                    setNotice({ type, text });
                    if (type === "success") slots.reload({ quiet: true });
                  }}
                />
              ))}
            </ul>
          )}
        </section>

        {isAdmin && (
          <CreateSlotForm
            date={date < today ? today : date}
            today={today}
            onCreated={(text, type = "success") => {
              setNotice({ type, text });
              slots.reload({ quiet: true });
            }}
          />
        )}
      </div>
    </AgencyShell>
  );
}

function SlotRow({ slot, editable, onDone }) {
  const [capacity, setCapacity] = useState(String(slot.capacity));
  const [savedCapacity, setSavedCapacity] = useState(slot.capacity);
  const [busy, setBusy] = useState(false);
  // Follow the server's value after a save without remounting the row.
  if (slot.capacity !== savedCapacity) {
    setSavedCapacity(slot.capacity);
    setCapacity(String(slot.capacity));
  }
  const [confirmOff, setConfirmOff] = useState(false);
  const pct = slot.capacity ? Math.min(100, Math.round((slot.booked / slot.capacity) * 100)) : 0;
  const changed = Number(capacity) !== slot.capacity;

  async function act(action, success) {
    setBusy(true);
    try {
      await action();
      onDone("success", success);
    } catch (err) {
      onDone("error", err.message);
    } finally {
      setBusy(false);
      setConfirmOff(false);
    }
  }

  return (
    <li className={`slot-admin${slot.isActive ? "" : " inactive"}`}>
      <div className="slot-admin-main">
        <strong>{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</strong>
        <span className="capacity-text">
          {slot.booked} of {slot.capacity} booked · {slot.remaining} left
          {!slot.isActive && <span className="closed-tag"><Lock size={13} /> Closed to new bookings</span>}
        </span>
        <span className="capacity-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
      </div>
      {editable && (
        <div className="slot-admin-actions">
          <form
            className="capacity-form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const value = Number(capacity);
              if (!Number.isInteger(value) || value < 1) return onDone("error", "Capacity must be a whole number of at least 1.");
              if (value < slot.booked) return onDone("error", `Capacity can't be below the ${slot.booked} deliveries already booked.`);
              act(() => agencyApi.updateSlot(slot.id, { capacity: value }), "Capacity updated.");
            }}
          >
            <label className="visually-hidden" htmlFor={`cap-${slot.id}`}>Capacity</label>
            <input id={`cap-${slot.id}`} type="number" min={Math.max(1, slot.booked)} max="999" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            <button type="submit" className="secondary-button compact" disabled={busy || !changed}>Save</button>
          </form>
          {slot.isActive ? (
            <button type="button" className="danger-button compact" disabled={busy} onClick={() => setConfirmOff(true)}>Close slot</button>
          ) : (
            <button type="button" className="secondary-button compact" disabled={busy} onClick={() => act(() => agencyApi.activateSlot(slot.id), "Slot re-opened for bookings.")}>Re-open</button>
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirmOff}
        title="Close this slot to new bookings?"
        confirmLabel="Close slot"
        busy={busy}
        onCancel={() => setConfirmOff(false)}
        onConfirm={() => act(() => agencyApi.deactivateSlot(slot.id), "Slot closed. Existing bookings are kept.")}
      >
        <p>
          Customers won't be able to choose {formatTime(slot.startTime)} – {formatTime(slot.endTime)} any more.
          {slot.booked > 0 ? ` The ${slot.booked} ${slot.booked === 1 ? "delivery" : "deliveries"} already booked stay booked.` : ""} You can re-open it later.
        </p>
      </ConfirmDialog>
    </li>
  );
}

function CreateSlotForm({ date, today, onCreated }) {
  const [form, setForm] = useState({ date, startTime: "09:00", endTime: "12:00", capacity: "5", repeat: "1" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Keep the form's date following the day picked in the strip.
  const [lastDate, setLastDate] = useState(date);
  if (date !== lastDate) {
    setLastDate(date);
    setForm((f) => ({ ...f, date }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    const capacity = Number(form.capacity);
    const repeat = Number(form.repeat);
    if (!form.date || form.date < today) return setError("Choose today or a later date.");
    if (form.startTime >= form.endTime) return setError("The slot must end after it starts.");
    if (!Number.isInteger(capacity) || capacity < 1) return setError("Capacity must be a whole number of at least 1.");

    setBusy(true);
    const made = [];
    const failed = [];
    for (let i = 0; i < repeat; i += 1) {
      const day = toDateInput(addDays(parseDateOnly(form.date), i));
      try {
        await agencyApi.createSlot({ date: day, startTime: form.startTime, endTime: form.endTime, capacity });
        made.push(day);
      } catch (err) {
        failed.push(`${formatSlotDate(day)}: ${err.message}`);
      }
    }
    setBusy(false);
    const window = `${formatTime(form.startTime)} – ${formatTime(form.endTime)}`;
    if (failed.length) {
      setError(`${made.length ? `Created ${made.length} of ${repeat}. ` : ""}Not created — ${failed.join("; ")}`);
      if (made.length) onCreated(`Created ${made.length} ${window} ${made.length === 1 ? "slot" : "slots"}.`);
    } else {
      onCreated(repeat === 1 ? `Slot ${window} created for ${formatSlotDate(form.date)}.` : `Created ${window} slots for ${repeat} days from ${formatSlotDate(form.date)}.`);
    }
  }

  return (
    <section className="panel" aria-labelledby="new-slot-title">
      <div className="panel-header"><h2 id="new-slot-title"><CalendarPlus size={19} /> Add a slot</h2></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        <div className="preset-row" role="group" aria-label="Common time windows">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`filter-chip${form.startTime === p.startTime && form.endTime === p.endTime ? " active" : ""}`}
              onClick={() => setForm((f) => ({ ...f, startTime: p.startTime, endTime: p.endTime }))}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="input-label" htmlFor="new-date">Date</label>
        <div className="input-wrap"><input id="new-date" type="date" min={today} value={form.date} onChange={set("date")} required /></div>
        <div className="form-pair">
          <div>
            <label className="input-label" htmlFor="new-start">Starts</label>
            <div className="input-wrap"><input id="new-start" type="time" step="900" value={form.startTime} onChange={set("startTime")} required /></div>
          </div>
          <div>
            <label className="input-label" htmlFor="new-end">Ends</label>
            <div className="input-wrap"><input id="new-end" type="time" step="900" value={form.endTime} onChange={set("endTime")} required /></div>
          </div>
        </div>
        <div className="form-pair">
          <div>
            <label className="input-label" htmlFor="new-capacity">Capacity</label>
            <div className="input-wrap"><input id="new-capacity" type="number" min="1" max="999" inputMode="numeric" value={form.capacity} onChange={set("capacity")} required /></div>
          </div>
          <div>
            <label className="input-label" htmlFor="new-repeat">Repeat for</label>
            <div className="input-wrap select-wrap">
              <select id="new-repeat" value={form.repeat} onChange={set("repeat")}>
                <option value="1">1 day</option>
                <option value="3">3 days</option>
                <option value="7">7 days</option>
                <option value="14">14 days</option>
              </select>
            </div>
          </div>
        </div>
        <p className="input-hint">Capacity is how many deliveries the slot can take. Slots on the same day can't overlap; customers see a slot until it is full.</p>
        <button type="submit" className="primary-button form-submit" disabled={busy}>{busy ? "Creating…" : "Create slot"}</button>
      </form>
    </section>
  );
}
