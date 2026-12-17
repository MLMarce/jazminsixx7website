"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  LogOut,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { copyTextToClipboard } from "@/lib/utils/format";
import { AdminShell } from "./AdminShell";

interface AdminGuardProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminGuard({
  title,
  description,
  actions,
  children,
}: AdminGuardProps) {
  const router = useRouter();
  const { configured, loading, profileLoading, session, user, isOwner, signOut } =
    useAuth();
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (!configured || loading) return;
    if (!session) {
      router.replace("/admin/login/");
    }
  }, [configured, loading, session, router]);

  if (!configured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#04070d] p-4">
        <div className="glass-card max-w-md rounded-3xl p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="mt-4 text-xl font-bold text-white">
            Faltan credenciales de Supabase
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Configurá{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            y{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            antes de acceder al panel administrativo.
          </p>
        </div>
      </main>
    );
  }

  if (loading || profileLoading || !session) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#04070d] text-slate-300">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        <p className="text-sm">Verificando sesión...</p>
      </main>
    );
  }

  if (!isOwner) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#04070d] p-4">
        <div className="glass-card max-w-lg rounded-3xl p-8 text-center">
          <ShieldAlert className="mx-auto h-11 w-11 text-rose-400" />
          <h1 className="mt-4 text-xl font-bold text-white">
            Usuario sin perfil propietario vinculado
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Iniciaste sesión como{" "}
            <span className="font-semibold text-white">{user?.email}</span>, pero
            este UUID aún no está asignado como propietario en la tabla{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              public.profiles
            </code>
            .
          </p>
          {user?.id && (
            <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-black/50 p-3.5 text-left font-mono text-xs text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">SQL para vincular en Supabase:</span>
                <button
                  type="button"
                  onClick={() => {
                    void copyTextToClipboard(
                      `UPDATE public.profiles SET user_id = '${user.id}';`,
                    ).then((ok) => {
                      if (ok) {
                        setCopiedSql(true);
                        setTimeout(() => setCopiedSql(false), 2000);
                      }
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-1 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                >
                  {copiedSql ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copiar SQL</span>
                    </>
                  )}
                </button>
              </div>
              <p className="break-all text-cyan-300">
                UPDATE public.profiles SET user_id = &apos;{user.id}&apos;;
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-5 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/25 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <AdminShell title={title} description={description} actions={actions}>
      {children}
    </AdminShell>
  );
}
