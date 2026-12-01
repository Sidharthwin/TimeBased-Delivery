import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Brand from "./Brand";

// Frame for signed-out pages (landing, login, signup): top navigation and footer.
export default function PublicLayout({ children }) {
  const { pathname } = useLocation();
  const onLanding = pathname === "/";

  return (
    <div className="app public">
      <header className="site-nav">
        <Brand />

        {onLanding && (
          <nav className="site-links" aria-label="Page sections">
            <a href="#how-it-works">How it works</a>
            <a href="#who-its-for">Who it's for</a>
          </nav>
        )}

        <div className="site-actions">
          {pathname !== "/login" && (
            <Link className="ghost-button compact nav-login" to="/login">Login</Link>
          )}
          {pathname !== "/signup" && (
            <Link className="primary-button compact" to="/signup">
              Get started <ArrowRight size={17} />
            </Link>
          )}
        </div>
      </header>

      <main className="site-main">{children}</main>

      <footer className="site-footer">
        <Brand />
        <p>Delivery at a time that suits you.</p>
        <small>© 2026 OnTime · Smart delivery. Your schedule.</small>
      </footer>
    </div>
  );
}
