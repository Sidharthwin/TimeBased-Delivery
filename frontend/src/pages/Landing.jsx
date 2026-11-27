import { Link } from "react-router-dom";
import {
  ArrowRight, Building2, CalendarClock, CalendarDays, ClipboardList, MapPin, PackageCheck,
  RefreshCcw, Route, Truck, UserRound,
} from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import RouteArt from "../components/art/RouteArt";

const STEPS = [
  {
    icon: MapPin,
    title: "Add pickup and delivery addresses",
    text: "Tell us where the parcel starts and where it should go. We show couriers that serve both PIN codes.",
  },
  {
    icon: CalendarDays,
    title: "Choose a delivery slot",
    text: "Pick a day and a time window when someone will be home. You see how many places are left.",
  },
  {
    icon: PackageCheck,
    title: "Follow every step",
    text: "See when your parcel is picked up, in transit, out for delivery and delivered.",
  },
];

const AUDIENCES = [
  {
    icon: UserRound,
    title: "Customers",
    points: ["Book a parcel in a few simple steps", "Change or cancel your delivery slot", "Track status by tracking number"],
  },
  {
    icon: Truck,
    title: "Delivery staff",
    points: ["See only your assigned parcels", "Large, clear status buttons", "Record delivery attempts on the go"],
  },
  {
    icon: Building2,
    title: "Courier agencies",
    points: ["Manage delivery slots and capacity", "Assign parcels to workers", "Watch daily operations at a glance"],
  },
];

export default function Landing() {
  return (
    <PublicLayout>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><CalendarClock size={16} /> Time-slot parcel delivery</span>
          <h1>
            Your parcel,
            <br />
            <span>delivered when you're home.</span>
          </h1>
          <p className="hero-lead">
            Book a parcel, choose the delivery time that suits you, and follow its journey from
            pickup to your door. No missed deliveries, no waiting all day.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" to="/signup">
              Book a parcel <ArrowRight size={19} />
            </Link>
            <Link className="secondary-button" to="/login">
              I already have an account
            </Link>
          </div>
          <ul className="hero-points">
            <li><CalendarDays size={17} /> Choose your time window</li>
            <li><RefreshCcw size={17} /> Reschedule or cancel</li>
            <li><ClipboardList size={17} /> Clear status timeline</li>
          </ul>
        </div>

        <div className="hero-visual">
          <RouteArt className="hero-map" />
          <div className="float-card pickup-card">
            <span className="float-icon forest"><Route size={18} /></span>
            <div>
              <small>Pickup</small>
              <strong>Sender's address</strong>
            </div>
          </div>
          <div className="float-card slot-float">
            <span className="float-icon amber"><CalendarClock size={18} /></span>
            <div>
              <small>Your delivery slot</small>
              <strong>Tomorrow · 10 AM – 1 PM</strong>
            </div>
            <em>Example</em>
          </div>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="section-head">
          <span className="section-kicker">How it works</span>
          <h2>Three simple steps</h2>
        </div>
        <ol className="steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="step-card">
              <span className="step-number">{i + 1}</span>
              <span className="step-icon"><Icon size={24} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section audience-band" id="who-its-for">
        <div className="section-head light">
          <span className="section-kicker">Who it's for</span>
          <h2>One platform, three simple views</h2>
        </div>
        <div className="audience-grid">
          {AUDIENCES.map(({ icon: Icon, title, points }) => (
            <article key={title} className="audience-card">
              <span className="audience-icon"><Icon size={24} /></span>
              <h3>{title}</h3>
              <ul>
                {points.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <p className="audience-note">
          Delivery staff and agency admins sign in with the account their courier agency created for them.
        </p>
      </section>

      <section className="section cta-band">
        <div>
          <h2>Ready to send a parcel?</h2>
          <p>Create a free customer account and book your first delivery slot in minutes.</p>
        </div>
        <Link className="primary-button compact cta-button" to="/signup">
          Create my account <ArrowRight size={18} />
        </Link>
      </section>
    </PublicLayout>
  );
}
