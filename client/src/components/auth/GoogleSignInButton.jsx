import { useEffect, useRef, useState } from "react";

import { authApi } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

const GIS_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise = null;

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GIS_SRC;
    s.async = true;
    s.defer = true;
    s.onload = resolve;
    s.onerror = () => { scriptPromise = null; reject(new Error("Failed to load Google")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * "Sign in with Google". Renders the official Google button, but ONLY if the
 * server has a Google client ID configured (fetched from /auth/google/config).
 * If not configured, renders nothing — so the app works without Google set up.
 */
function GoogleSignInButton({ onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const holder = useRef(null);
  const [clientId, setClientId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    authApi.googleConfig()
      .then((c) => { if (!cancelled) setClientId(c?.clientId || ""); })
      .catch(() => setClientId(""));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !holder.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (resp) => {
            try {
              await loginWithGoogle(resp.credential);
              onSuccess?.();
            } catch (e) {
              onError?.(e.response?.data?.message || "Google sign-in failed");
            }
          },
        });
        window.google.accounts.id.renderButton(holder.current, {
          theme: "outline",
          size: "large",
          width: 320,
          text: "continue_with",
        });
      })
      .catch(() => onError?.("Could not load Google sign-in"));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  if (clientId === null || clientId === "") return null;

  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3 text-xs text-ink-500">
        <span className="h-px flex-1 bg-cream-200" /> or <span className="h-px flex-1 bg-cream-200" />
      </div>
      <div ref={holder} className="flex justify-center" />
    </div>
  );
}

export default GoogleSignInButton;
