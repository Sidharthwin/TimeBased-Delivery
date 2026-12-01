import { Link, useLocation } from "react-router-dom";
import { CalendarClock, ClipboardList, MapPin } from "lucide-react";
import PublicLayout from "./PublicLayout";
import RouteArt from "./art/RouteArt";

const BENEFITS = [
  { icon: CalendarClock, text: "Choose a delivery time when you're home" },
  { icon: MapPin, text: "Separate pickup and delivery addresses" },
  { icon: ClipboardList, text: "See every status update in one place" },
];

// Login / Sign Up frame: brand panel on the left, the form card on the right.
export default function AuthLayout({ children }) {
  return (
    <PublicLayout>
      <section className="auth-page">
        <aside className="auth-aside">
          <h2>Smart delivery. Your schedule.</h2>
          <ul>
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text}><span><Icon size={18} /></span>{text}</li>
            ))}
          </ul>
          <RouteArt className="auth-art" />
        </aside>

        <div className="auth-card">{children}</div>
      </section>
    </PublicLayout>
  );
}

// Login / Sign Up tab strip used at the top of both auth cards.
export function AuthTabs() {
  const { pathname, state } = useLocation();
  return (
    <div className="auth-tabs" role="tablist">
      <Link role="tab" aria-selected={pathname === "/login"} className={pathname === "/login" ? "tab active" : "tab"} to="/login" state={state}>
        Login
      </Link>
      <Link role="tab" aria-selected={pathname === "/signup"} className={pathname === "/signup" ? "tab active" : "tab"} to="/signup" state={state}>
        Sign up
      </Link>
    </div>
  );
}
