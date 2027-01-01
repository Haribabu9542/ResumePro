"use client";

import Keycloak from "keycloak-js";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";

type AuthStatus = "loading" | "ready" | "unconfigured" | "error";

interface AuthContextValue {
  authenticated: boolean;
  status: AuthStatus;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  accessToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue>({
  authenticated: false,
  status: "loading",
  login: async () => {},
  logout: async () => {},
  accessToken: async () => {
    throw new Error("Authentication is not initialized.");
  },
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [keycloak, setKeycloak] = useState<Keycloak | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_KEYCLOAK_URL;
    const realm = process.env.NEXT_PUBLIC_KEYCLOAK_REALM;
    const clientId = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID;
    if (!url || !realm || !clientId) {
      setStatus("unconfigured");
      return;
    }

    const client = new Keycloak({ url, realm, clientId });
    let mounted = true;
    client.init({ onLoad: "check-sso", pkceMethod: "S256", checkLoginIframe: false })
      .then((isAuthenticated) => {
        if (!mounted) return;
        setKeycloak(client);
        setAuthenticated(isAuthenticated);
        setStatus("ready");
      })
      .catch(() => {
        if (mounted) setStatus("error");
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async () => {
    if (!keycloak) throw new Error("Keycloak authentication is not configured.");
    await keycloak.login();
  }, [keycloak]);

  const logout = useCallback(async () => {
    if (!keycloak) return;
    await keycloak.logout({ redirectUri: window.location.origin });
  }, [keycloak]);

  const accessToken = useCallback(async () => {
    if (!keycloak?.authenticated) throw new Error("Sign in to use AI features.");
    await keycloak.updateToken(30);
    if (!keycloak.token) throw new Error("Your sign-in session has expired. Please sign in again.");
    return keycloak.token;
  }, [keycloak]);

  return (
    <AuthContext.Provider value={{ authenticated, status, login, logout, accessToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
