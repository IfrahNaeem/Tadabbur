"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});

type FormValues = z.infer<typeof schema>;

const inputClass =
  "w-full rounded-lg border border-navy-light/40 bg-navy-dark px-4 py-2.5 text-cream placeholder:text-cream/35 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors";

const labelClass = "block text-sm font-medium text-cream/80 mb-1.5";

export default function ForgotPasswordPage() {
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setFormError(null);

    const supabase = createBrowserSupabaseClient();
    const redirectTo = `${window.location.origin}/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo,
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    setSuccess(true);
  };

  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-gold/40 bg-navy-light/90 backdrop-blur-sm shadow-2xl overflow-hidden">
      <div className="px-8 pt-8 pb-6 text-center space-y-2">
        <KeyRound className="h-10 w-10 text-gold mx-auto" strokeWidth={1.75} />
        <h1 className="text-2xl font-bold text-cream">Reset your password</h1>
        <p className="text-sm text-cream/60">
          Enter your email and we&apos;ll send you a reset link
        </p>
      </div>

      <div className="px-8 pb-8">
        {success ? (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <p className="text-sm text-cream/80 leading-relaxed">
              Check your email for the reset link
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gold hover:text-gold-light transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={inputClass}
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="mt-1 text-xs text-red-400">
                  {form.formState.errors.email.message}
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
                  Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </button>

            <p className="text-center pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm text-cream/50 hover:text-gold transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
