"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { errorMessage, getToken, login } from "@/lib/businessApi";
import { Alert, Field, Spinner, TextInput, cardClass, primaryButtonClass } from "@/components/business/ui";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const expired = searchParams.get("expired") === "1";
  const destination = next === "register" ? "/business/dashboard?register=1" : "/business/dashboard";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!expired && getToken()) router.replace(destination);
  }, [expired, destination, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const fieldErrors: typeof errors = {};
    if (!identifier.trim()) fieldErrors.identifier = "Enter your email, phone number or username";
    if (!password) fieldErrors.password = "Enter your password";
    setErrors(fieldErrors);
    if (fieldErrors.identifier || fieldErrors.password) return;

    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      router.push(destination);
    } catch (err) {
      setFormError(errorMessage(err, "Sign-in failed. Please try again."));
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md"
    >
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-extrabold mb-3">
          Business <span className="text-[#57370D] dark:text-[#E8B26A]">sign in</span>
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          {next === "register"
            ? "Sign in with your ShareDrive account, then register your company."
            : "Use your ShareDrive account to manage your company."}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className={`${cardClass} p-6 md:p-8`}>
        <fieldset disabled={submitting} className="space-y-5">
          {expired && <Alert tone="info">Your session has ended. Please sign in again.</Alert>}
          <Field id="login-identifier" label="Email, phone or username" required error={errors.identifier}>
            <TextInput
              id="login-identifier"
              autoComplete="username"
              required
              value={identifier}
              error={errors.identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setErrors((p) => ({ ...p, identifier: undefined }));
              }}
            />
          </Field>
          <Field id="login-password" label="Password" required error={errors.password}>
            <TextInput
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              error={errors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((p) => ({ ...p, password: undefined }));
              }}
            />
          </Field>
          {formError && <Alert tone="error">{formError}</Alert>}
          <button type="submit" className={`${primaryButtonClass} w-full`}>
            {submitting && <Spinner />}
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </fieldset>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
        New to ShareDrive for Business?{" "}
        <Link href="/business#register" className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline">
          Register your company
        </Link>
      </p>
      <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        Forgot your password? Reset it in the ShareDrive app.
      </p>
    </motion.div>
  );
}

export default function BusinessLoginPage() {
  return (
    <main className="bg-white dark:bg-[#0f0f0f] text-gray-900 dark:text-gray-100 min-h-screen pt-20">
      <section className="py-16 px-6 flex justify-center relative">
        <div className="absolute inset-0 bg-[#57370D]/5 dark:bg-transparent -z-10" />
        <Suspense
          fallback={
            <div className="py-24 text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Spinner /> Loading…
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
