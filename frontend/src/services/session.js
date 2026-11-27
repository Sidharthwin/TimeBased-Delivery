// Where the login session lives in the browser.
// "Remember me" on  -> localStorage   (survives closing the browser)
// "Remember me" off -> sessionStorage (cleared when the tab/browser closes)

const TOKEN_KEY = "swiftslot.token";
const USER_KEY = "swiftslot.user";

function store(kind) {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // storage blocked (private mode, cookies disabled, ...)
  }
}

function read(key) {
  for (const kind of ["session", "local"]) {
    try {
      const value = store(kind)?.getItem(key);
      if (value != null) return { value, kind };
    } catch {
      // ignore and try the next store
    }
  }
  return null;
}

export function getToken() {
  return read(TOKEN_KEY)?.value ?? null;
}

export function getStoredUser() {
  const entry = read(USER_KEY);
  if (!entry) return null;
  try {
    return JSON.parse(entry.value);
  } catch {
    return null;
  }
}

export function clearSession() {
  for (const kind of ["session", "local"]) {
    try {
      store(kind)?.removeItem(TOKEN_KEY);
      store(kind)?.removeItem(USER_KEY);
    } catch {
      // ignore
    }
  }
}

export function saveSession(token, user, { persist = true } = {}) {
  clearSession();
  try {
    const target = store(persist ? "local" : "session");
    target?.setItem(TOKEN_KEY, token);
    target?.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // The session works for this page view but won't survive a reload.
  }
}

// Refresh the saved profile in whichever store currently holds the token.
export function updateStoredUser(user) {
  const kind = read(TOKEN_KEY)?.kind;
  if (!kind) return;
  try {
    store(kind)?.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}
