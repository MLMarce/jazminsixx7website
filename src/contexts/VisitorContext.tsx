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
  currency: VisitorCurrency | null;
  isArgentina: boolean;
  registered: boolean;
  registering: boolean;
}

const VisitorContext = createContext<VisitorContextType | null>(null);

export function VisitorProvider({
  children,
}: {
  children: ReactNode;
}): React.ReactNode {
  const [state, setState] = useState<VisitorContextType>({
    countryCode: null,
    countryName: null,
    currency: null,
    isArgentina: false,
    registered: false,
    registering: true,
  });

  useEffect(() => {
    let cancelled = false;

    const register = async () => {
      try {
        const res = await fetch("/api/visitor", { method: "POST" });
        const json = await res.json();

        if (!cancelled && json.ok) {
          const currency: VisitorCurrency =
            json.currency === "ARS" ? "ARS" : "USD";
          setState({
            countryCode: json.countryCode ?? null,
            countryName: json.countryName ?? null,
            currency,
            isArgentina: json.countryCode === "AR",
            registered: true,
            registering: false,
          });
        } else if (!cancelled) {
          setState((prev) => ({
            ...prev,
            registering: false,
            currency: "USD",
          }));
        }
      } catch {
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            registering: false,
            currency: "USD",
          }));
        }
      }
    };

    void register();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <VisitorContext.Provider value={state}>{children}</VisitorContext.Provider>
  );
}

export function useVisitor(): VisitorContextType {
  const ctx = useContext(VisitorContext);
  if (!ctx) {
    throw new Error("useVisitor must be used within a VisitorProvider");
  }
  return ctx;
}
