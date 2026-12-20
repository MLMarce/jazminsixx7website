"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type VisitorCurrency = "ARS" | "USD";

export interface VisitorContextType {
  countryCode: string | null;
  countryName: string | null;
  currency: VisitorCurrency;
  isArgentina: boolean;
  registered: boolean;
  registering: boolean;
  error: string | null;
  setCurrency: (currency: VisitorCurrency) => void;
}

const VisitorContext = createContext<VisitorContextType | null>(null);

const CURRENCY_STORAGE_KEY = "jazmin_currency";

function loadSavedCurrency(): VisitorCurrency | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (raw === "ARS" || raw === "USD") return raw;
  } catch {
    // ignore
  }
  return null;
}

export function VisitorProvider({
  children,
}: {
  children: ReactNode;
}): React.ReactNode {
  const [state, setState] = useState<VisitorContextType>({
    countryCode: null,
    countryName: null,
    currency: loadSavedCurrency() ?? "USD",
    isArgentina: loadSavedCurrency() === "ARS",
    registered: false,
    registering: true,
    error: null,
    setCurrency: () => {},
  });

  const setCurrency = (currency: VisitorCurrency) => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore
    }
    setState((prev) => ({
      ...prev,
      currency,
      isArgentina: currency === "ARS",
    }));
  };

  useEffect(() => {
    let cancelled = false;

    const register = async () => {
      const endpoints = ["/api/visitor", "/.netlify/functions/visitor"];
      let lastError: string | null = null;

      for (const endpoint of endpoints) {
        if (cancelled) break;
        try {
          const res = await fetch(endpoint, { method: "POST" });
          const json = await res.json();

          if (json.ok) {
            const detected: VisitorCurrency = json.currency === "ARS" ? "ARS" : "USD";
            // Si el usuario ya había elegido una moneda manualmente, no la sobrescribimos.
            const saved = loadSavedCurrency();
            const finalCurrency = saved ?? detected;

            setState((prev) => ({
              ...prev,
              countryCode: json.countryCode ?? null,
              countryName: json.countryName ?? null,
              currency: finalCurrency,
              isArgentina: finalCurrency === "ARS",
              registered: true,
              registering: false,
              error: null,
            }));
            return;
          } else {
            lastError = json.error ?? "Error desconocido";
          }
        } catch (err) {
          lastError = err instanceof Error ? err.message : String(err);
        }
      }

      if (!cancelled) {
        setState((prev) => ({
          ...prev,
          registering: false,
          error: lastError ?? "No se pudo registrar la visita",
        }));
      }
    };

    void register();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <VisitorContext.Provider value={{ ...state, setCurrency }}>
      {children}
    </VisitorContext.Provider>
  );
}

export function useVisitor(): VisitorContextType {
  const ctx = useContext(VisitorContext);
  if (!ctx) {
    throw new Error("useVisitor must be used within a VisitorProvider");
  }
  return ctx;
}
