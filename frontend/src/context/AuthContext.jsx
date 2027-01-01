import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getRedirectResult, onAuthStateChanged } from "firebase/auth";
import { auth, firebaseConfigError, isFirebaseConfigured } from "../firebase";
import { logoutUser } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    getRedirectResult(auth).catch(() => {
      // Redirect errors surface on sign-in page if needed
    });

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      displayName: user?.displayName || user?.email?.split("@")[0] || "Developer",
      email: user?.email || "",
      photoURL: user?.photoURL || null,
      emailVerified: Boolean(user?.emailVerified),
      firebaseConfigured: isFirebaseConfigured,
      configError: firebaseConfigError,
      getIdToken,
      logout,
    }),
    [user, loading, getIdToken, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
