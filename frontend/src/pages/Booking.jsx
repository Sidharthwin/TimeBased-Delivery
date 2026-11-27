import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import CustomerShell from "./customer/CustomerShell";
import { useAuth } from "../auth/useAuth";
import { customerApi } from "../services/api";
import { useSavedLocation } from "../location/useSavedLocation";

// Same rules the backend enforces (consignment.controller.js).
const PHONE_RE = /^(?:\+91[- ]?)?[6-9]\d{9}$/;
const PIN_RE = /^\d{6}$/;
const WEIGHT_RE = /^\d+(?:\.\d{1,3})?$/;

const FIELDS = {
  sender: [
    { key: "senderName", label: "Full name", autoComplete: "name" },
    { key: "senderPhone", label: "Mobile number", placeholder: "10-digit mobile", inputMode: "tel", autoComplete: "tel" },
    { key: "senderAddress", label: "Pickup address", wide: true, autoComplete: "street-address" },
    { key: "senderPostalCode", label: "PIN code", placeholder: "6 digits", inputMode: "numeric", autoComplete: "postal-code" },
  ],
  receiver: [
    { key: "receiverName", label: "Full name" },
    { key: "receiverPhone", label: "Mobile number", placeholder: "10-digit mobile", inputMode: "tel" },
    { key: "receiverAddress", label: "Delivery address", wide: true },
    { key: "receiverPostalCode", label: "PIN code", placeholder: "6 digits", inputMode: "numeric" },
  ],
  package: [
    { key: "packageDescription", label: "What's inside", placeholder: "e.g. Books, documents", wide: true },
    { key: "packageWeight", label: "Weight (kg)", placeholder: "e.g. 1.5", inputMode: "decimal" },
  ],
};

function validate(form) {
  const errors = {};
  Object.values(FIELDS).flat().forEach(({ key }) => {
    if (!form[key].trim()) errors[key] = "Required";
  });
  ["senderPhone", "receiverPhone"].forEach((key) => {
    if (!errors[key] && !PHONE_RE.test(form[key].trim())) errors[key] = "Enter a valid Indian mobile number";
  });
  ["senderPostalCode", "receiverPostalCode"].forEach((key) => {
    if (!errors[key] && !PIN_RE.test(form[key].trim())) errors[key] = "PIN code must be 6 digits";
  });
  const weight = form.packageWeight.trim();
  if (!errors.packageWeight && (!WEIGHT_RE.test(weight) || Number(weight) <= 0)) {
    errors.packageWeight = "Enter a positive weight, up to 3 decimals";
  }
  if (!form.agencyId) errors.agencyId = "Choose a courier";
  return errors;
}

// Customer creates a consignment, then continues to pick a delivery slot.
export default function Booking() {
  const { user } = useAuth();
  const { location } = useSavedLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => {
    const initial = Object.fromEntries(Object.values(FIELDS).flat().map(({ key }) => [key, ""]));
    return { ...initial, senderName: user?.name || "", agencyId: "" };
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [agencies, setAgencies] = useState([]);
  const [agencyState, setAgencyState] = useState("idle"); // idle | loading | ready | error
  const [agencyError, setAgencyError] = useState("");

  const from = form.senderPostalCode.trim();
  const to = form.receiverPostalCode.trim();
  const pinsReady = PIN_RE.test(from) && PIN_RE.test(to);

  // Look up couriers serving both PIN codes once both are valid.
  useEffect(() => {
    if (!pinsReady) {
      setAgencyState("idle");
      setAgencies([]);
      return undefined;
    }
    let cancelled = false;
    setAgencyState("loading");
    const timer = setTimeout(() => {
      customerApi
        .servingAgencies([from, to])
        .then((res) => {
          if (cancelled) return;
          const list = res.data || [];
          setAgencies(list);
          setAgencyState("ready");
          setForm((prev) => ({
            ...prev,
            agencyId: list.some((a) => a.id === prev.agencyId) ? prev.agencyId : list.length === 1 ? list[0].id : "",
          }));
        })
        .catch((err) => {
          if (cancelled) return;
          setAgencyError(err.message);
          setAgencyState("error");
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [from, to, pinsReady]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  // Only on request: copy the saved location's PIN (and area, if the address is
  // still empty) into the sender or receiver section. The customer completes it.
  function fillFromLocation(party) {
    if (!location) return;
    const pinKey = `${party}PostalCode`;
    const addressKey = `${party}Address`;
    setForm((prev) => ({
      ...prev,
      [pinKey]: location.postalCode,
      [addressKey]: prev[addressKey].trim() ? prev[addressKey] : location.label.startsWith("PIN ") ? "" : `${location.label}, `,
    }));
    setErrors((prev) => ({ ...prev, [pinKey]: undefined }));
    document.getElementById(addressKey)?.focus();
  }

  function locationButton(party) {
    if (!location) return null;
    return (
      <button type="button" className="fill-location" onClick={() => fillFromLocation(party)}>
        <MapPin size={15} /> Use my location ({location.postalCode})
      </button>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));
      body.packageWeight = Number(body.packageWeight);
      const res = await customerApi.createConsignment(body);
      navigate(`/customer/consignments/${res.data.id}/slots`, { replace: true, state: { justCreated: true } });
    } catch (err) {
      setSubmitError(err.message);
      setSubmitting(false);
    }
  }

  function renderField({ key, label, placeholder, inputMode, autoComplete, wide }) {
    return (
      <div key={key} className={wide ? "field wide" : "field"}>
        <label className="input-label" htmlFor={key}>{label}</label>
        <div className={`input-wrap${errors[key] ? " invalid" : ""}`}>
          <input
            id={key}
            value={form[key]}
            placeholder={placeholder}
            inputMode={inputMode}
            autoComplete={autoComplete || "off"}
            aria-invalid={Boolean(errors[key])}
            onChange={(e) => update(key, e.target.value)}
          />
        </div>
        {errors[key] && <p className="field-error">{errors[key]}</p>}
      </div>
    );
  }

  return (
    <CustomerShell title="Book a delivery" subtitle="Tell us about the parcel. You'll choose a delivery slot next.">
      <form className="panel booking-form" onSubmit={handleSubmit} noValidate>
        {submitError && <div className="form-error" role="alert">{submitError}</div>}

        <fieldset className="form-section">
          <legend>Sender · pickup</legend>
          {locationButton("sender")}
          <div className="form-grid">{FIELDS.sender.map(renderField)}</div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Receiver · delivery</legend>
          {locationButton("receiver")}
          <div className="form-grid">{FIELDS.receiver.map(renderField)}</div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Package</legend>
          <div className="form-grid">{FIELDS.package.map(renderField)}</div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Courier</legend>
          {agencyState === "idle" && (
            <p className="muted">Enter both PIN codes to see couriers that deliver on this route.</p>
          )}
          {agencyState === "loading" && <p className="muted">Finding couriers for {from} → {to}…</p>}
          {agencyState === "error" && <div className="form-error" role="alert">{agencyError}</div>}
          {agencyState === "ready" && agencies.length === 0 && (
            <div className="form-error" role="alert">
              No courier on SwiftSlot serves both {from} and {to} yet. Check the PIN codes or try another route.
            </div>
          )}
          {agencyState === "ready" && agencies.length > 0 && (
            <div className="agency-options" role="radiogroup" aria-label="Courier">
              {agencies.map((agency) => (
                <label key={agency.id} className={`agency-option${form.agencyId === agency.id ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="agency"
                    value={agency.id}
                    checked={form.agencyId === agency.id}
                    onChange={() => update("agencyId", agency.id)}
                  />
                  <Building2 size={18} />
                  <span>{agency.name}</span>
                </label>
              ))}
            </div>
          )}
          {errors.agencyId && agencyState === "ready" && agencies.length > 0 && (
            <p className="field-error">{errors.agencyId}</p>
          )}
        </fieldset>

        <button type="submit" className="primary-button form-submit" disabled={submitting}>
          {submitting ? "Creating parcel…" : <>Continue to delivery slot <ArrowRight size={17} /></>}
        </button>
      </form>
    </CustomerShell>
  );
}
