"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useSignIn } from "@clerk/nextjs";
import { Shield, Lock, Mail, Eye, EyeOff, KeyRound, Loader2, AlertCircle } from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "errors" in error &&
    Array.isArray((error as { errors?: Array<{ longMessage?: string; message?: string }> }).errors)
  ) {
    const firstError = (error as { errors: Array<{ longMessage?: string; message?: string }> }).errors[0];
    return firstError?.longMessage ?? firstError?.message ?? "Authentication failed.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred during authentication.";
}

export function OpsAccessForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const { signIn } = useSignIn();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [needsEmailCode, setNeedsEmailCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const redirectUrl = searchParams.get("redirect_url");
  const targetPath = redirectUrl && redirectUrl.startsWith("/admin") ? redirectUrl : "/admin/dashboard";

  // If already authenticated as admin, jump straight to the admin console
  useEffect(() => {
    if (authLoaded && isSignedIn) {
      router.replace(targetPath);
    }
  }, [authLoaded, isSignedIn, router, targetPath]);

  async function handlePasswordLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!signIn || isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await signIn.password({
        emailAddress: email.trim(),
        password: password.trim(),
      });

      if (response.error) {
        throw new Error(response.error.longMessage ?? response.error.message);
      }

      if (signIn.status === "complete") {
        const { error } = await signIn.finalize();
        if (error) {
          throw new Error(error.longMessage ?? error.message);
        }
        router.replace(targetPath);
        return;
      }

      const emailFactor = signIn.supportedSecondFactors.find(
        (factor) => factor.strategy === "email_code",
      );

      if (emailFactor) {
        const { error: emailError } = await signIn.mfa.sendEmailCode();
        if (emailError) {
          throw new Error(emailError.longMessage ?? emailError.message);
        }
        setNeedsEmailCode(true);
        return;
      }

      setErrorMessage("Additional verification is required for this account.");
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMfaVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!signIn || isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await signIn.mfa.verifyEmailCode({
        code: code.trim(),
      });

      if (error) {
        throw new Error(error.longMessage ?? error.message);
      }

      const { error: finalizeError } = await signIn.finalize();
      if (finalizeError) {
        throw new Error(finalizeError.longMessage ?? finalizeError.message);
      }

      router.replace(targetPath);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[#090D16] px-4 py-8 text-slate-100 font-sans select-none">
      <div className="w-full max-w-md">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <StudoraLogo symbolOnly className="h-10 w-10 text-white" />
          </div>
          <div className="flex items-center justify-center gap-1.5 mb-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Shield className="h-3 w-3" />
              Internal Operations
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Staff Access
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {needsEmailCode
              ? "Enter second-factor authentication code"
              : "Authentication required for internal tools"}
          </p>
        </div>

        {/* Card Box */}
        <div className="rounded-xl border border-slate-800 bg-[#0E1320] p-6 shadow-2xl backdrop-blur">
          {errorMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!needsEmailCode ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold font-mono tracking-wider uppercase text-slate-400 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="admin@studora.com.ng"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold font-mono tracking-wider uppercase text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    className="w-full h-11 pl-10 pr-10 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !email.trim() || !password.trim()}
                className="w-full h-11 mt-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Authenticate & Launch</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleMfaVerify} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold font-mono tracking-wider uppercase text-slate-400 mb-1.5">
                  Verification Code
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter security code"
                    autoComplete="one-time-code"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition disabled:opacity-50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !code.trim()}
                className="w-full h-11 mt-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <span>Verify & Proceed</span>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Security Notice */}
        <p className="mt-6 text-center text-[11px] text-slate-600 font-mono">
          UNAUTHORIZED ACCESS IS PROHIBITED AND MONITORED
        </p>
      </div>
    </main>
  );
}
