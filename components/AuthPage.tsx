"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  CalendarDays,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth, useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { Spinner, LinkSpinner } from "@/components/ui/spinner";
import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import {
  validateDisplayNamePart,
} from "@/lib/student-content-policy";

type AuthMode = "login" | "signup";
type AuthPageProps = { mode: AuthMode; initialNotice?: string; returnTo?: string };
type AuthValues = {
  fullName: string;
  email: string;
  password: string;
  agreed: boolean;
};

const featureItems = {
  login: [
    { icon: FileText, title: "Access resources", text: "Notes, past questions, and saved materials." },
    { icon: Users, title: "Stay updated", text: "Campus updates and course activity in one place." },
    { icon: BookOpen, title: "Save and organize", text: "Bookmark what matters for later study." },
  ],
  signup: [
    { icon: BookOpen, title: "Courses", text: "Resources" },
    { icon: Brain, title: "AI study", text: "Sage" },
    { icon: CalendarDays, title: "Smart", text: "Schedules" },
    { icon: Bell, title: "Campus", text: "Updates" },
  ],
} as const;

const copy = {
  login: {
    eyebrow: "Your smarter student workspace",
    heroTitle: "Welcome back to Studora",
    heroText: "Log in to continue your journey and access your resources, updates, and Sage.",
    cardTitle: "Welcome back",
    cardText: "Log in to your account and continue where you left off.",
    switchText: "Don't have an account?",
    switchHref: "/signup",
    switchLabel: "Sign up",
    submitLabel: "Sign in",
    testimonial: "Studora has made it easier to find the right resources when I need them.",
    name: "Daniel O.",
    meta: "Computer Science, 300 Level",
    avatarInitials: "DO",
  },
  signup: {
    eyebrow: "Your smarter student workspace",
    heroTitle: "Join Studora and study smarter.",
    heroText: "Access courses, resources, Sage, schedules, and campus updates in one focused workspace.",
    cardTitle: "Create account",
    cardText: "Join Studora and take control of your academic journey.",
    switchText: "Already have an account?",
    switchHref: "/login",
    switchLabel: "Sign in",
    submitLabel: "Create account",
    testimonial: "Studora keeps me organized and focused. Everything I need for school, in one place.",
    name: "Alex O.",
    meta: "300 Level, Computer Science",
    avatarInitials: "AO",
  },
} satisfies Record<AuthMode, Record<string, string>>;

function getClerkErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "errors" in error &&
    Array.isArray((error as { errors?: Array<{ longMessage?: string; message?: string }> }).errors)
  ) {
    const firstError = (error as { errors: Array<{ longMessage?: string; message?: string }> }).errors[0];
    return firstError?.longMessage ?? firstError?.message ?? "Something went wrong.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function validateName(value: string, label: "First name" | "Last name") {
  const validation = validateDisplayNamePart(value, label);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  return validation.value;
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.57-5.17 3.57-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3.02c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54V6.62H1.26a12 12 0 0 0 0 10.76l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

function Field({
  label,
  name,
  placeholder,
  icon: Icon,
  type = "text",
  value,
  onChange,
  trailing,
  autoComplete,
  disabled,
  required,
}: {
  label: string;
  name: keyof AuthValues | "code";
  placeholder: string;
  icon: typeof Mail;
  type?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  trailing?: ReactNode;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 dark:max-lg:text-slate-400">
        {label}
      </span>
      <span className="flex h-12 items-center gap-2.5 rounded-full border border-[#e2e8f0] bg-slate-50 px-5 text-slate-400 transition focus-within:border-sky-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-100 dark:max-lg:border-white/10 dark:max-lg:bg-white/5 dark:max-lg:focus-within:ring-sky-400/20 lg:h-[44px] lg:rounded-[12px]">
        <Icon className="h-[15px] w-[15px] shrink-0" strokeWidth={2} />
        <input
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          className="min-w-0 flex-1 bg-transparent text-base font-medium text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 dark:max-lg:text-white lg:text-[13px]"
        />
        {trailing}
      </span>
    </label>
  );
}

function SidePanel({ mode }: { mode: AuthMode }) {
  const c = copy[mode];
  const isSignup = mode === "signup";

  return (
    <aside className="relative hidden overflow-hidden bg-[radial-gradient(circle_at_82%_17%,rgba(168,85,247,0.36),transparent_26%),linear-gradient(135deg,#11175a_0%,#3020d8_48%,#6b38f5_100%)] px-7 py-8 text-white lg:flex lg:flex-col lg:justify-between xl:px-10">
      <div className="pointer-events-none absolute right-[-60px] top-[-60px] h-[220px] w-[220px] rounded-full border border-white/10" />
      <div className="pointer-events-none absolute right-[-100px] top-[-100px] h-[320px] w-[320px] rounded-full border border-white/[0.07]" />
      <div className="pointer-events-none absolute bottom-[-20px] right-[-20px] h-20 w-20 rounded-full bg-violet-500/20" />

      <div className="relative">
        <StudoraLogo compact className="mb-9 h-8 w-auto text-white" />

        {isSignup && (
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold text-white">
            <Bell className="h-3.5 w-3.5" />
            {c.eyebrow}
          </span>
        )}

        <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.04em] xl:text-[32px]">
          {mode === "login" ? (
            <>
              Welcome back
              <br />
              to <span className="text-violet-300">Studora</span>
            </>
          ) : (
            <>
              Join Studora and
              <br />
              <span className="text-violet-300">study smarter.</span>
            </>
          )}
        </h1>
        <div className="mb-4 mt-3 h-[3px] w-10 rounded-full bg-violet-300/80" />
        <p className="mb-6 max-w-[380px] text-[13px] leading-[1.7] text-white/80">
          {c.heroText}
        </p>

        {isSignup ? (
          <div className="grid grid-cols-4 gap-3">
            {featureItems.signup.map((item) => (
              <div key={item.title} className="text-center">
                <span className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/12 bg-white/10">
                  <item.icon className="h-4 w-4 text-white" strokeWidth={2} />
                </span>
                <span className="block text-[11px] font-bold text-white">{item.title}</span>
                <span className="block text-[10px] text-white/65">{item.text}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {featureItems.login.map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/12 bg-white/10">
                  <item.icon className="h-4 w-4 text-white" strokeWidth={2} />
                </span>
                <span>
                  <span className="block text-[12px] font-bold text-white">{item.title}</span>
                  <span className="block text-[11px] leading-5 text-white/70">{item.text}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="relative mt-6 rounded-[16px] border border-white/12 bg-white/10 p-5 backdrop-blur-sm">
        <div className="mb-2.5 text-[12px] tracking-[0.1em] text-amber-300">★★★★★</div>
        <p className="mb-4 text-[13px] leading-[1.7] text-white">
          &quot;{c.testimonial}&quot;
        </p>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-indigo-600">
            {c.avatarInitials}
          </span>
          <span>
            <span className="block text-[12px] font-bold text-white">{c.name}</span>
            <span className="block text-[11px] text-white/65">{c.meta}</span>
          </span>
        </div>
      </div>
    </aside>
  );
}

function AuthForm({
  mode,
  initialNotice = "",
}: {
  mode: AuthMode;
  initialNotice?: string;
}) {
  const c = copy[mode];
  const router = useRouter();
  const isSignup = mode === "signup";
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const clerk = useClerk();
  const [values, setValues] = useState<AuthValues>({
    fullName: "",
    email: "",
    password: "",
    agreed: false,
  });
  const [verificationCode, setVerificationCode] = useState("");
  const [codeCursor, setCodeCursor] = useState(0);
  const [needsEmailCode, setNeedsEmailCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState(initialNotice);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isLoaded = authLoaded && Boolean(isSignup ? signUp : signIn);
  const onboardingUrl = "/student/onboarding";
  const redirectTarget = onboardingUrl;

  const fieldDisabled = isSubmitting || needsEmailCode;
  const hasLoginDetails = values.email.trim().length > 0 && values.password.trim().length > 0;
  const hasSignupDetails =
    values.fullName.trim().length > 0 &&
    values.email.trim().length > 0 &&
    values.password.trim().length > 0 &&
    values.agreed;
  const hasVerificationCode = /^\d{6}$/.test(verificationCode);
  const canSubmit =
    isLoaded &&
    !isSubmitting &&
    (needsEmailCode ? hasVerificationCode : isSignup ? hasSignupDetails : hasLoginDetails);

  useEffect(() => {
    if (isLoaded && isSignedIn && !isSubmitting) {
      router.replace(redirectTarget);
    }
  }, [isLoaded, isSignedIn, isSubmitting, redirectTarget, router]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, type, value, checked } = event.target;
    const maxLengthByName: Record<string, number> = {
      email: 160,
      fullName: 121,
      password: 128,
    };
    setValues((current) => ({
      ...current,
      [name]:
        type === "checkbox"
          ? checked
          : clampRateLimitedInput(value, maxLengthByName[name] ?? 160),
    }));
  }

  function handleCodeChange(event: ChangeEvent<HTMLInputElement>) {
    setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6));
  }

  async function syncStudentMetadata() {
    const response = await clientRateLimitedFetch(
      "/api/auth/student-metadata",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ agreed: values.agreed }),
      },
      {
        key: "auth-student-metadata",
        limit: 4,
        minIntervalMs: 1500,
        windowMs: 60_000,
      },
    );
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;

    if (!response.ok) {
      throw new Error(payload?.error ?? "Could not update student profile metadata.");
    }
  }

  async function finalizeAuth(target: string) {
    const resource = isSignup ? signUp : signIn;

    if (!resource) {
      return;
    }

    const { error } = await resource.finalize();

    if (error) {
      throw new Error(error.longMessage ?? error.message);
    }

    if (isSignup) {
      await syncStudentMetadata();
    }

    router.replace(target);
  }

  async function handleSignup() {
    if (!signUp) {
      return;
    }
    const [first, ...remainingNames] = values.fullName.trim().split(/\s+/);
    const firstName = validateName(first, "First name");
    const lastName = validateName(remainingNames.join(" ") || first, "Last name");
    const emailAddress = values.email.trim().toLowerCase();

    if (!values.agreed) {
      setErrorMessage("Please agree to the terms and privacy policy to continue.");
      return;
    }

    const { error } = await signUp.password({
      firstName,
      lastName,
      emailAddress,
      password: values.password,
      legalAccepted: true,
      unsafeMetadata: {
        onboardingComplete: false,
      },
    });

    if (error) {
      throw new Error(error.longMessage ?? error.message);
    }

    if (signUp.status === "complete") {
      await finalizeAuth(onboardingUrl);
      return;
    }

    if (signUp.unverifiedFields.includes("email_address")) {
      const { error: emailError } = await signUp.verifications.sendEmailCode();

      if (emailError) {
        throw new Error(emailError.longMessage ?? emailError.message);
      }

      setNeedsEmailCode(true);
      setNotice("Check your email for the verification code.");
      return;
    }

    setErrorMessage("Additional verification is required for this account.");
  }

  async function handleSignIn() {
    if (!signIn) {
      return;
    }

    const { error } = await signIn.password({
      emailAddress: values.email,
      password: values.password,
    });

    if (error) {
      throw new Error(error.longMessage ?? error.message);
    }

    if (signIn.status === "complete") {
      await finalizeAuth(onboardingUrl);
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
      setNotice("Enter the security code Clerk sent to your email.");
      return;
    }

    setErrorMessage("Additional verification is required for this account.");
  }

  async function handleVerifyCode() {
    const resource = isSignup ? signUp : signIn;

    if (!resource) {
      return;
    }

    if (isSignup) {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: verificationCode,
      });

      if (error) {
        throw new Error(error.longMessage ?? error.message);
      }

      await finalizeAuth(onboardingUrl);
      return;
    }

    const { error } = await signIn.mfa.verifyEmailCode({
      code: verificationCode,
    });

    if (error) {
      throw new Error(error.longMessage ?? error.message);
    }

    await finalizeAuth(onboardingUrl);
  }

  async function handleGoogleAuth() {
    setErrorMessage("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const authResource = isSignup ? clerk.client.signUp : clerk.client.signIn;

      await authResource.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: onboardingUrl,
      });
      // Browser is navigating to Google now; leave isSubmitting true.
    } catch (error) {
      setErrorMessage(getClerkErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");
    setIsSubmitting(true);

    try {
      if (needsEmailCode) {
        await handleVerifyCode();
      } else if (isSignup) {
        await handleSignup();
      } else {
        await handleSignIn();
      }
    } catch (error) {
      setErrorMessage(getClerkErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 text-left lg:text-center">
        <div className="mb-3 flex items-center justify-between text-[#1d9bf0] lg:hidden">
          {isSignup ? <UserPlus className="h-7 w-7" strokeWidth={2} /> : <Lock className="h-7 w-7" strokeWidth={2} />}
          <Link href="/" aria-label="Back to guest feed" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-slate-950 hover:bg-black/5 dark:text-white dark:hover:bg-white/5"><X size={23} /></Link>
        </div>
        <h1 className="text-[22px] lg:text-[24px] font-bold tracking-[-0.03em] text-slate-950 dark:max-lg:text-white">
          {c.cardTitle}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:max-lg:text-slate-400 lg:mx-auto lg:max-w-[340px] lg:text-[13px] lg:leading-5">
          {c.cardText}
        </p>
      </div>

      {!needsEmailCode && (
        <div className="mb-4">
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isSubmitting || !isLoaded}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[#e2e8f0] bg-white text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:max-lg:border-white/10 dark:max-lg:bg-white/5 dark:max-lg:text-slate-200 lg:h-[46px] lg:rounded-[12px] lg:text-[13px]"
          >
            {isSubmitting ? <Spinner /> : <GoogleIcon className="h-[16px] w-[16px]" />}
            Continue with Google
          </button>
          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200 dark:max-lg:bg-white/10" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
              Or
            </span>
            <span className="h-px flex-1 bg-slate-200 dark:max-lg:bg-white/10" />
          </div>
        </div>
      )}

      <form className="space-y-3 sm:space-y-3.5" onSubmit={handleSubmit}>
        {isSignup && (
            <Field
              label="Full name"
              name="fullName"
              placeholder="Enter your full name"
              icon={User}
              value={values.fullName}
              onChange={handleChange}
              autoComplete="name"
              disabled={fieldDisabled}
              required
            />
        )}

        <Field
          label="Email address"
          name="email"
          placeholder={isSignup ? "Enter your email address" : "Enter your email"}
          icon={Mail}
          type="email"
          value={values.email}
          onChange={handleChange}
          autoComplete="email"
          disabled={fieldDisabled}
          required
        />

        <Field
          label="Password"
          name="password"
          placeholder={isSignup ? "Create password" : "Enter your password"}
          icon={Lock}
          type={passwordVisible ? "text" : "password"}
          value={values.password}
          onChange={handleChange}
          autoComplete={isSignup ? "new-password" : "current-password"}
          disabled={fieldDisabled}
          required
          trailing={
            <button
              type="button"
              onClick={() => setPasswordVisible((current) => !current)}
              disabled={fieldDisabled}
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordVisible ? (
                <EyeOff className="h-[14px] w-[14px]" strokeWidth={2} />
              ) : (
                <Eye className="h-[14px] w-[14px]" strokeWidth={2} />
              )}
            </button>
          }
        />

        {needsEmailCode && (
          <label className="block">
            <span className="mb-2 block text-xs font-semibold text-slate-500">Verification code</span>
            <span className="group relative block">
              <input
                name="code"
                aria-label="Six-digit verification code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                value={verificationCode}
                onChange={handleCodeChange}
                onSelect={(event) => setCodeCursor(event.currentTarget.selectionStart ?? verificationCode.length)}
                onPaste={(event) => {
                  event.preventDefault();
                  const code = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  setVerificationCode(code);
                  setCodeCursor(code.length);
                }}
                disabled={isSubmitting}
                required
                className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
              />
              <span aria-hidden="true" className="grid grid-cols-6 gap-2">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <span key={index} className={`flex h-12 items-center justify-center rounded-2xl border bg-slate-50 text-xl font-semibold text-slate-950 transition group-focus-within:border-sky-400 dark:max-lg:bg-white/5 dark:max-lg:text-white ${index === Math.min(codeCursor, 5) ? "border-slate-300 group-focus-within:ring-2 group-focus-within:ring-sky-200" : "border-slate-200 dark:max-lg:border-white/10"}`}>
                    {verificationCode[index] ?? ""}
                  </span>
                ))}
              </span>
            </span>
          </label>
        )}

        {isSignup ? (
          <label className="flex items-start gap-3 py-2 text-[12px] font-medium leading-5 text-slate-500">
            <input
              type="checkbox"
              name="agreed"
              checked={values.agreed}
              onChange={handleChange}
              disabled={fieldDisabled}
              required
              className="mt-1 h-4 w-4 rounded border-slate-300 accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <span>
              I agree to Studora&apos;s{" "}
              <Link href="/terms" className="font-bold text-[#1d9bf0] lg:text-indigo-600">Terms of Service</Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-bold text-[#1d9bf0] lg:text-indigo-600">Privacy Policy</Link>.
            </span>
          </label>
        ) : (
          <div className="flex items-center justify-between gap-4 text-[12px] font-semibold text-slate-500">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-indigo-600" />
              Remember me
            </label>
            <Link href="#" className="shrink-0 text-[#1d9bf0] lg:text-indigo-600">Forgot password?</Link>
          </div>
        )}

        {isSignup && <div id="clerk-captcha" />}

        {notice && (
          <p className="rounded-[12px] bg-indigo-50 px-3.5 py-2 text-[12px] font-semibold leading-5 text-indigo-700">
            {notice}
          </p>
        )}

        {errorMessage && (
          <p className="rounded-[12px] bg-rose-50 px-3.5 py-2 text-[12px] font-semibold leading-5 text-rose-700">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="relative flex h-12 w-full items-center justify-center rounded-full bg-[#1d9bf0] px-4 text-center text-sm font-bold text-white transition hover:bg-[#1a8cd8] disabled:cursor-not-allowed disabled:opacity-70 lg:h-[46px] lg:gap-2.5 lg:rounded-[12px] lg:bg-gradient-to-r lg:from-indigo-600 lg:to-violet-600"
        >
          {isSubmitting && <Spinner className="absolute left-4" />}
          {isSubmitting ? "Please wait..." : needsEmailCode ? "Verify code" : c.submitLabel}
          <ArrowRight className="hidden h-4 w-4 lg:block" strokeWidth={2.6} />
        </button>
      </form>

      <p className="mt-4 text-center text-[12px] font-medium text-slate-500">
        {c.switchText}{" "}
        <Link href={c.switchHref} prefetch className="relative inline-block pr-7 font-bold text-[#1d9bf0] lg:text-indigo-600">{c.switchLabel}<LinkSpinner /></Link>
      </p>
    </div>
  );
}

export function AuthPage({ mode, initialNotice }: AuthPageProps) {

  useEffect(() => {
    try { window.sessionStorage.removeItem("studora:guest-return"); } catch { /* Storage may be unavailable. */ }
  }, []);

  return (
    <main className="min-h-dvh bg-white px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 text-slate-950 dark:max-lg:bg-[#080808] lg:bg-[radial-gradient(circle_at_15%_10%,rgba(99,102,241,0.08),transparent_26%),linear-gradient(180deg,#ffffff_0%,#f7f7ff_100%)] lg:px-8 lg:py-5">
      <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-[1360px] flex-col lg:min-h-[calc(100dvh-2.5rem)]">
        <header className="flex h-14 shrink-0 items-center justify-center lg:hidden">
          <Link href="/" aria-label="Studora home" className="text-xl font-black tracking-[-0.05em] text-[#1d9bf0]">STUDORA</Link>
        </header>

        <section className="mx-auto my-auto grid w-full max-w-md overflow-visible py-5 lg:mt-4 lg:max-w-none lg:flex-1 lg:overflow-hidden lg:rounded-[20px] lg:border lg:border-[#e2e8f0] lg:bg-white lg:py-0 lg:shadow-[0_20px_60px_rgba(15,23,42,0.09)] lg:grid-cols-[0.52fr_0.48fr] xl:grid-cols-[0.5fr_0.5fr]">
          <SidePanel mode={mode} />

          <div className="flex min-w-0 items-start justify-center px-3 py-4 lg:items-center lg:px-10 lg:py-8 xl:px-12">
            <div className="w-full max-w-[440px]">
              <AuthForm mode={mode} initialNotice={initialNotice} />
            </div>
          </div>
        </section>

        <div className="hidden shrink-0 items-center justify-center gap-2 py-3.5 text-[11px] font-semibold text-slate-400 lg:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" strokeWidth={2} />
          Your data is safe with us. We never share your information.
        </div>
      </div>
    </main>
  );
}
