import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import AuthLayout, { AuthTabs } from "../components/AuthLayout";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { useAuth } from "../auth/useAuth";

// One login for every role: the backend decides whether the account is a
// customer, delivery worker, dispatcher, agency admin or platform admin, and
// PublicOnlyRoute then redirects to the matching dashboard.
export default function Login() {
  const { login, loginWithGoogle } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, remember });
      // Success: PublicOnlyRoute sees the new session and redirects.
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  async function handleGoogle(credential) {
    setError("");
    setSubmitting(true);
    try {
      await loginWithGoogle(credential, { remember });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-heading">
        <span className="auth-kicker">Welcome back</span>
        <h2>Log in to SwiftSlot</h2>
        <p>Customers, delivery staff and agency admins all log in here.</p>
      </div>

      <AuthTabs />

      {error && <div className="form-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <label className="input-label" htmlFor="login-email">Email address</label>
        <div className="input-wrap">
          <Mail size={19} />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <label className="input-label" htmlFor="login-password">Password</label>
        <div className="input-wrap">
          <LockKeyhole size={19} />
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="eye-button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        <div className="form-options">
          <label className="remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember me
          </label>
        </div>

        <button type="submit" className="primary-button" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
          {!submitting && <ArrowRight size={19} />}
        </button>
      </form>

      <div className="divider"><span>or continue with</span></div>

      <GoogleSignInButton text="signin_with" onCredential={handleGoogle} onError={setError} />

      <p className="signup-text">
        Don't have an account?
        <Link to="/signup" state={location.state}>Create one</Link>
      </p>

      <div className="security-note">
        <ShieldCheck size={15} />
        Your information is protected and secure
      </div>
    </AuthLayout>
  );
}
