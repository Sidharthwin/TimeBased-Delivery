import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Info, LockKeyhole, Mail, ShieldCheck, User } from "lucide-react";
import AuthLayout, { AuthTabs } from "../components/AuthLayout";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { useAuth } from "../auth/useAuth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mirrors the backend rules in POST /api/auth/register.
function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Please enter your full name.";
  if (!form.email.trim()) errors.email = "Please enter your email address.";
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Please enter a valid email address.";
  if (!form.password) errors.password = "Please create a password.";
  else if (form.password.length < 8) errors.password = "Password must be at least 8 characters.";
  if (!form.confirmPassword) errors.confirmPassword = "Please confirm your password.";
  else if (form.password !== form.confirmPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

// Public sign-up always creates a CUSTOMER account. Agency staff accounts are
// created by their agency admin, and agency admins by the platform admin.
export default function Signup() {
  const { register, loginWithGoogle } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      // Success: the new customer is logged in and redirected by PublicOnlyRoute.
    } catch (err) {
      if (err.status === 409) setFieldErrors({ email: err.message });
      else setError(err.message);
      setSubmitting(false);
    }
  }

  async function handleGoogle(credential) {
    setError("");
    setSubmitting(true);
    try {
      await loginWithGoogle(credential);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  function field(name, { label, icon: Icon, type = "text", placeholder, autoComplete, toggle }) {
    const id = `signup-${name}`;
    const message = fieldErrors[name];
    return (
      <>
        <label className="input-label" htmlFor={id}>{label}</label>
        <div className={message ? "input-wrap invalid" : "input-wrap"}>
          <Icon size={19} />
          <input
            id={id}
            type={type}
            autoComplete={autoComplete}
            placeholder={placeholder}
            value={form[name]}
            aria-invalid={Boolean(message)}
            aria-describedby={message ? `${id}-error` : undefined}
            onChange={(e) => update(name, e.target.value)}
          />
          {toggle}
        </div>
        {message && <p className="field-error" id={`${id}-error`}>{message}</p>}
      </>
    );
  }

  const passwordType = showPassword ? "text" : "password";
  const eyeToggle = (
    <button
      type="button"
      className="eye-button"
      aria-label={showPassword ? "Hide password" : "Show password"}
      onClick={() => setShowPassword(!showPassword)}
    >
      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
    </button>
  );

  return (
    <AuthLayout>
      <div className="auth-heading">
        <span className="auth-kicker">New customer</span>
        <h2>Create your account</h2>
        <p>Create a customer account to book parcels and choose your delivery slot.</p>
      </div>

      <AuthTabs />

      {error && <div className="form-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        {field("name", { label: "Full name", icon: User, placeholder: "Enter your full name", autoComplete: "name" })}
        {field("email", { label: "Email address", icon: Mail, type: "email", placeholder: "Enter your email address", autoComplete: "email" })}
        {field("password", { label: "Password", icon: LockKeyhole, type: passwordType, placeholder: "At least 8 characters", autoComplete: "new-password", toggle: eyeToggle })}
        {field("confirmPassword", { label: "Confirm password", icon: LockKeyhole, type: passwordType, placeholder: "Re-enter your password", autoComplete: "new-password" })}

        <button type="submit" className="primary-button form-submit" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
          {!submitting && <ArrowRight size={19} />}
        </button>
      </form>

      <div className="divider"><span>or sign up with</span></div>

      <GoogleSignInButton text="signup_with" onCredential={handleGoogle} onError={setError} />

      <div className="auth-note">
        <Info size={16} />
        <p>
          Delivery workers, dispatchers and agency admins don't sign up here. Their accounts
          are created by their agency.
        </p>
      </div>

      <p className="signup-text">
        Already have an account?
        <Link to="/login" state={location.state}>Log in</Link>
      </p>

      <div className="security-note">
        <ShieldCheck size={15} />
        Your information is protected and secure
      </div>
    </AuthLayout>
  );
}
