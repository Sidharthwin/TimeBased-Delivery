import { useEffect, useRef, useState } from "react";

// Renders Google's official "Sign in with Google" button (Google Identity
// Services). Google hands back an ID token ("credential") which we send to
// POST /api/auth/google; the backend verifies it with the same client ID.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let scriptPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Failed to load Google sign-in"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function GoogleSignInButton({ onCredential, onError, text = "continue_with" }) {
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => {
            if (response?.credential) onCredentialRef.current?.(response.credential);
            else onErrorRef.current?.("Google sign-in was cancelled.");
          },
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text,
          width: Math.min(400, containerRef.current.offsetWidth || 360),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLoadFailed(true);
        onErrorRef.current?.("Couldn't load Google sign-in. Check your connection.");
      });

    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!CLIENT_ID || loadFailed) {
    return (
      <button type="button" className="google-fallback" disabled>
        <span className="google-logo">G</span>
        {CLIENT_ID ? "Google sign-in unavailable" : "Google sign-in not configured"}
      </button>
    );
  }

  return <div ref={containerRef} className="google-button-slot" />;
}
