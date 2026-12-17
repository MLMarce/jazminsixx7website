"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/contexts/ToastContext";

interface PasswordFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  withLockIcon?: boolean;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  withLockIcon = false,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-slate-300"
      >
        {label}
      </label>
      <div className="relative">
        {withLockIcon && (
          <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-500" />
        )}
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-white/10 bg-black/50 py-3 pr-11 ${
            withLockIcon ? "pl-10" : "pl-4"
          } text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute top-2.5 right-2.5 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  const router = useRouter();
  const toast = useToast();
  const {
    configured,
    loading,
    profileLoading,
    session,
    isRecoveryMode,
    signIn,
    sendPasswordReset,
    updatePassword,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !profileLoading && session && !isRecoveryMode) {
      router.replace("/admin/");
    }
  }, [loading, profileLoading, session, isRecoveryMode, router]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Completá tu email y contraseña.");
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      toast.success("Bienvenida", "Sesión iniciada correctamente.");
      router.replace("/admin/");
    } catch (err) {
      toast.error(
        "No se pudo iniciar sesión",
        err instanceof Error ? err.message : "Credenciales inválidas.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Ingresá tu email administrativo.");
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      toast.success(
        "Correo enviado",
        "Revisá tu bandeja de entrada para restablecer la contraseña.",
      );
      setMode("login");
    } catch (err) {
      toast.error(
        "Error al enviar recuperación",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Las contraseñas no coinciden.");
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      toast.success("Contraseña actualizada", "Ya podés operar en el panel.");
      router.replace("/admin/");
    } catch (err) {
      toast.error(
        "No se pudo actualizar la contraseña",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#04070d] px-4 py-12">
      <div className="pointer-events-none absolute inset-0 cyan-ambient-glow" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a la landing pública</span>
          </Link>
        </div>

        <div className="glass-card rounded-3xl p-7 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
              {isRecoveryMode ? (
                <KeyRound className="h-6 w-6" />
              ) : (
                <Sparkles className="h-6 w-6" />
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {isRecoveryMode
                ? "Nueva contraseña"
                : mode === "login"
                  ? "Panel Administrativo"
                  : "Recuperar acceso"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {isRecoveryMode
                ? "Ingresá tu nueva contraseña para completar la recuperación."
                : mode === "login"
                  ? "Acceso privado exclusivo para la propietaria."
                  : "Te enviaremos un enlace seguro a tu correo administrativo."}
            </p>
          </div>

          {!configured ? (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-center text-xs leading-relaxed text-amber-200">
              Supabase aún no está configurado en el entorno. Definí{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </div>
          ) : isRecoveryMode ? (
            <form onSubmit={(e) => void handleUpdatePassword(e)} className="space-y-4">
              <PasswordField
                id="new-password"
                label="Nueva contraseña"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                minLength={8}
              />
              <PasswordField
                id="confirm-password"
                label="Confirmar contraseña"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Repetí la contraseña"
                autoComplete="new-password"
                minLength={8}
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Guardar nueva contraseña</span>
              </button>
            </form>
          ) : mode === "login" ? (
            <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@tudominio.com"
                    className="w-full rounded-xl border border-white/10 bg-black/50 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <PasswordField
                id="login-password"
                label="Contraseña"
                value={password}
                onChange={setPassword}
                placeholder="••••••••"
                autoComplete="current-password"
                withLockIcon
              />

              <button
                type="submit"
                disabled={submitting || loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-300 disabled:opacity-60 transition-all"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Ingresar al panel</span>
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Correo electrónico registrado
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@tudominio.com"
                    className="w-full rounded-xl border border-white/10 bg-black/50 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Enviar enlace de recuperación</span>
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Volver al inicio de sesión
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
