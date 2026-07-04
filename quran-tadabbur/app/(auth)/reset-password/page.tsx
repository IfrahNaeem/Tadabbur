"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createBrowserSupabaseClient } from "@/lib/supabase";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

const inputClass =
  "w-full rounded-lg border border-navy-light/40 bg-navy-dark px-4 py-2.5 text-cream placeholder:text-cream/35 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors";

const labelClass = "block text-sm font-medium text-cream/80 mb-1.5";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    async function prepareRecoverySession() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setFormError("This reset link is invalid or has expired.");
          setCheckingSession(false);
          return;
        }
        setSessionReady(true);
        setCheckingSession(false);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setSessionReady(true);
      }

      setCheckingSession(false);
    }

    void prepareRecoverySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session?.user) {
        setSessionReady(true);
        setCheckingSession(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      router.push("/login");
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [success, router]);

  const onSubmit = async (values: FormValues) => {
    setFormError(null);

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    await supabase.auth.signOut();
    setSuccess(true);
  };

  if (checkingSession) {
    return (
      <div className="w-full max-w-[420px] rounded-2xl border border-gold/40 bg-navy-light/90 p-8 shadow-2xl animate-pulse space-y-4">
        <div className="h-10 w-10 rounded-full bg-gold/20 mx-auto" />
        <div className="h-6 bg-cream/10 rounded mx-auto w-48" />
        <div className="h-10 bg-cream/10 rounded-lg" />
        <div className="h-10 bg-cream/10 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-gold/40 bg-navy-light/90 backdrop-blur-sm shadow-2xl overflow-hidden">
      <div className="px-8 pt-8 pb-6 text-center space-y-2">
        <KeyRound className="h-10 w-10 text-gold mx-auto" strokeWidth={1.75} />
        <h1 className="text-2xl font-bold text-cream">Set a new password</h1>
        <p className="text-sm text-cream/60">Choose a strong password for your account</p>
      </div>

      <div className="px-8 pb-8">
        {success ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <p className="text-lg font-semibold text-cream">Password updated!</p>
            <p className="text-sm text-cream/60">Redirecting you to login…</p>
          </div>
        ) : !sessionReady ? (
          <div className="text-center space-y-4 py-2">
            <p className="text-sm text-red-400">
              {formError ?? "This reset link is invalid or has expired."}
            </p>
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-gold hover:text-gold-light transition-colors"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="password" className={labelClass}>
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className={cn(inputClass, "pr-11")}
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/40 hover:text-cream transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="mt-1 text-xs text-red-400">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  className={cn(inputClass, "pr-11")}
                  {...form.register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/40 hover:text-cream transition-colors"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {formError && (
              <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-gold py-2.5 text-sm font-semibold text-navy hover:bg-gold-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating…
                </>
              ) : (
                "Update password"
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
