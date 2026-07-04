"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createBrowserSupabaseClient } from "@/lib/supabase";

type Tab = "login" | "signup";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = z
  .object({
    fullName: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;

const inputClass =
  "w-full rounded-lg border border-navy-light/40 bg-navy-dark px-4 py-2.5 text-cream placeholder:text-cream/35 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors";

const labelClass = "block text-sm font-medium text-cream/80 mb-1.5";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-red-400">{message}</p>;
}

function getAuthCallbackUrl() {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
  return `${origin}/auth/callback?next=/dashboard`;
}

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("login");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "signup") {
      setTab("signup");
    }
    if (params.get("error") === "auth_failed") {
      setFormError("Authentication failed. Please try signing in again.");
    }
  }, []);

  useEffect(() => {
    async function checkSession() {
      const supabase = createBrowserSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        router.replace("/dashboard");
        return;
      }
      setCheckingAuth(false);
    }

    void checkSession();
  }, [router]);

  const authCallbackUrl = getAuthCallbackUrl();

  const onLogin = async (values: LoginValues) => {
    setFormError(null);
    setMagicLinkSent(false);

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  const onMagicLink = async () => {
    setFormError(null);

    const email = loginForm.getValues("email");
    const parsed = z.string().email().safeParse(email);
    if (!parsed.success) {
      loginForm.setError("email", { message: "Enter a valid email for magic link" });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: authCallbackUrl },
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    setMagicLinkSent(true);
  };

  const onSignup = async (values: SignupValues) => {
    setFormError(null);

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { name: values.fullName },
        emailRedirectTo: authCallbackUrl,
      },
    });

    if (error) {
      setFormError(error.message);
      return;
    }

    setSignupSuccess(true);
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setFormError(null);
    setMagicLinkSent(false);
    setSignupSuccess(false);
  };

  if (checkingAuth) {
    return (
      <div className="w-full max-w-[420px] rounded-2xl border border-gold/30 bg-navy-light/80 p-8 shadow-xl animate-pulse space-y-4">
        <div className="h-10 w-10 rounded-full bg-gold/20 mx-auto" />
        <div className="h-6 bg-cream/10 rounded mx-auto w-48" />
        <div className="h-4 bg-cream/10 rounded mx-auto w-64" />
        <div className="space-y-3 pt-4">
          <div className="h-10 bg-cream/10 rounded-lg" />
          <div className="h-10 bg-cream/10 rounded-lg" />
          <div className="h-11 bg-gold/20 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-gold/40 bg-navy-light/90 backdrop-blur-sm shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="px-8 pt-8 pb-4 text-center space-y-2">
        <BookOpen className="h-10 w-10 text-gold mx-auto" strokeWidth={1.75} />
        <h1 className="text-2xl font-bold">
          <span className="text-white">Quran </span>
          <span className="text-gold">Tadabbur</span>
        </h1>
        <p className="text-sm text-cream/60">Your personal reflection journey</p>
      </div>

      {/* Tabs */}
      {!signupSuccess && (
        <div className="flex border-b border-gold/20 mx-8">
          {(["login", "signup"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => switchTab(item)}
              className={cn(
                "flex-1 pb-3 text-sm font-semibold transition-colors relative",
                tab === item ? "text-gold" : "text-cream/45 hover:text-cream/70"
              )}
            >
              {item === "login" ? "Login" : "Sign Up"}
              {tab === item && (
                <motion.span
                  layoutId="auth-tab-underline"
                  className="absolute bottom-0 left-2 right-2 h-0.5 bg-gold rounded-full"
                />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="px-8 py-6">
        <AnimatePresence mode="wait">
          {signupSuccess ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="text-center space-y-4 py-4"
            >
              <CheckCircle2 className="h-14 w-14 text-emerald-400 mx-auto" />
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-cream">
                  Check your email!
                </h2>
                <p className="text-sm text-cream/70 leading-relaxed">
                  We sent you a confirmation link.
                </p>
                <p className="text-xs text-cream/50">
                  Click the link in your email to activate your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSignupSuccess(false);
                  switchTab("login");
                }}
                className="text-sm font-medium text-gold hover:text-gold-light transition-colors"
              >
                Back to Login
              </button>
            </motion.div>
          ) : tab === "login" ? (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.2 }}
            >
              <form
                onSubmit={loginForm.handleSubmit(onLogin)}
                className="space-y-4"
                noValidate
              >
                <div>
                  <label htmlFor="login-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={inputClass}
                    {...loginForm.register("email")}
                  />
                  <FieldError message={loginForm.formState.errors.email?.message} />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className={labelClass + " mb-0"}>
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-cream/45 hover:text-gold transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className={cn(inputClass, "pr-11")}
                      {...loginForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/40 hover:text-cream transition-colors"
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <FieldError message={loginForm.formState.errors.password?.message} />
                </div>

                {formError && (
                  <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}
                {magicLinkSent && (
                  <p className="text-sm text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded-lg px-3 py-2">
                    Magic link sent! Check your email to sign in.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loginForm.formState.isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-gold py-2.5 text-sm font-semibold text-navy hover:bg-gold-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loginForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    "Sign In"
                  )}
                </button>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-cream/15" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-navy-light/90 px-3 text-cream/40">or</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loginForm.formState.isSubmitting}
                  onClick={() => void onMagicLink()}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-gold/50 py-2.5 text-sm font-medium text-cream hover:border-gold hover:text-gold transition-colors disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" />
                  Continue with Magic Link
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="signup"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
            >
              <form
                onSubmit={signupForm.handleSubmit(onSignup)}
                className="space-y-4"
                noValidate
              >
                <div>
                  <label htmlFor="signup-name" className={labelClass}>
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    className={inputClass}
                    {...signupForm.register("fullName")}
                  />
                  <FieldError message={signupForm.formState.errors.fullName?.message} />
                </div>

                <div>
                  <label htmlFor="signup-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={inputClass}
                    {...signupForm.register("email")}
                  />
                  <FieldError message={signupForm.formState.errors.email?.message} />
                </div>

                <div>
                  <label htmlFor="signup-password" className={labelClass}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showSignupPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      className={cn(inputClass, "pr-11")}
                      {...signupForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/40 hover:text-cream transition-colors"
                      aria-label={showSignupPassword ? "Hide password" : "Show password"}
                    >
                      {showSignupPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <FieldError message={signupForm.formState.errors.password?.message} />
                </div>

                <div>
                  <label htmlFor="signup-confirm" className={labelClass}>
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Repeat password"
                      className={cn(inputClass, "pr-11")}
                      {...signupForm.register("confirmPassword")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/40 hover:text-cream transition-colors"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <FieldError message={signupForm.formState.errors.confirmPassword?.message} />
                </div>

                {formError && (
                  <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={signupForm.formState.isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-gold py-2.5 text-sm font-semibold text-navy hover:bg-gold-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {signupForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account…
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      {!signupSuccess && (
        <p className="px-8 pb-8 text-center text-[11px] leading-relaxed text-cream/35">
          By continuing you agree to our{" "}
          <Link href="#" className="underline hover:text-cream/55">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="#" className="underline hover:text-cream/55">
            Privacy Policy
          </Link>
        </p>
      )}
    </div>
  );
}
