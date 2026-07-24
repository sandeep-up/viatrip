import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";

import api, { setAccessToken, setOnUnauthorized } from "../services/api.js";
import { authApi } from "../services/authService.js";

/**
 * Auth context — the single owner of "who is signed in?" state.
 *
 * The access token lives only in memory (via `setAccessToken` on the axios
 * instance). The refresh token lives in an httpOnly cookie set by the server.
 * On page load we call `/auth/refresh` once: if the cookie is valid we hydrate
 * the user; otherwise we render as an anonymous session.
 */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const applySession = useCallback((session) => {
    setAccessToken(session?.accessToken ?? null);
    setUser(session?.user ?? null);
  }, []);

  const signOut = useCallback(async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    applySession(null);
  }, [applySession]);

  // Wire the axios 401 handler to log the user out client-side.
  useEffect(() => {
    setOnUnauthorized(() => setUser(null));
  }, []);

  // Hydrate on mount.
  useEffect(() => {
    (async () => {
      try {
        const session = await authApi.refresh();
        applySession(session);
      } catch {
        applySession(null);
      } finally {
        setInitializing(false);
      }
    })();
  }, [applySession]);

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(user),

      loginWithPassword: async (payload) => {
        const session = await authApi.login(payload);
        applySession(session);
        return session.user;
      },
      register: async (payload) => {
        const session = await authApi.register(payload);
        applySession(session);
        return session; // includes requiresEmailVerification
      },
      beginOtp: (payload) => authApi.beginOtp(payload),
      verifyOtp: async (payload) => {
        const session = await authApi.verifyOtp(payload);
        applySession(session);
        return session; // includes user + isNew
      },
      loginWithGoogle: async (credential) => {
        const session = await authApi.googleLogin(credential);
        applySession(session);
        return session.user;
      },
      forgotPassword: (email) => authApi.forgotPassword(email),
      resetPassword: async (payload) => {
        const session = await authApi.resetPassword(payload);
        applySession(session);
        return session.user;
      },
      // Email / phone verification (logged-in user)
      sendVerification: (channel) => authApi.sendVerification(channel),
      confirmVerification: async (channel, code) => {
        const { user: fresh } = await authApi.confirmVerification(channel, code);
        setUser(fresh);
        return fresh;
      },
      signOut,
      refetchMe: async () => {
        const { user: fresh } = await authApi.me();
        setUser(fresh);
      },
    }),
    [user, initializing, applySession, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
