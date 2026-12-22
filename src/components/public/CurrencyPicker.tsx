"use client";

import React from "react";
import { Banknote, DollarSign, Globe } from "lucide-react";
import { useVisitor } from "@/contexts/VisitorContext";

export function CurrencyPicker() {
  const { currency, setCurrency, countryCode, registering } = useVisitor();

  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs backdrop-blur-sm">
      {countryCode && !registering && (
        <span className="text-slate-400 uppercase">{countryCode}</span>
      )}
      {registering && (
        <span className="text-slate-500 animate-pulse">Detectando…</span>
      )}
      <button
        type="button"
        onClick={() => setCurrency("ARS")}
        aria-pressed={currency === "ARS"}
        className={`rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
          currency === "ARS"
            ? "bg-cyan-500/20 text-cyan-300"
            : "text-slate-400 hover:text-white"
        }`}
      >
        <Banknote className="h-3 w-3 mr-1" /> ARS
      </button>
      <button
        type="button"
        onClick={() => setCurrency("USD")}
        aria-pressed={currency === "USD"}
        className={`rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
          currency === "USD"
            ? "bg-cyan-500/20 text-cyan-300"
            : "text-slate-400 hover:text-white"
        }`}
      >
        <DollarSign className="h-3 w-3 mr-1" /> USD
      </button>
      <Globe className="h-3 w-3 ml-1 text-slate-500" />
    </div>
  );
}
