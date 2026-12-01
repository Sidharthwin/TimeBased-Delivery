import { useState } from "react";
import ConfirmDialog from "./ConfirmDialog";
import { customerApi } from "../services/api";
import { formatSlot } from "../utils/format";

// Confirms and cancels a customer's delivery slot. `booking` null = closed.
export default function CancelSlotDialog({ booking, onCancel, onDone, onError }) {
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await customerApi.cancelBooking(booking.id);
      onDone();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={!!booking}
      title="Cancel this delivery slot?"
      confirmLabel="Cancel slot"
      cancelLabel="Keep slot"
      busy={busy}
      onCancel={onCancel}
      onConfirm={confirm}
    >
      {booking && (
        <p>
          The slot <strong>{formatSlot(booking.slot)}</strong> will be released. The parcel stays booked with the
          courier, and you can choose a new slot any time.
        </p>
      )}
    </ConfirmDialog>
  );
}
