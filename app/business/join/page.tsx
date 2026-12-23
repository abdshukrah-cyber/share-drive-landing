"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { GetApp, WEB_APP_URL } from "@/components/get-app";
import {
  errorMessage,
  formatDate,
  parseApiDate,
  previewInvite,
  type CompanyInvitePreview,
} from "@/lib/businessApi";
import {
  Alert,
  CopyButton,
  Field,
  Spinner,
  TextInput,
  cardClass,
  primaryButtonClass,
} from "@/components/business/ui";

const CODE_RE = /^[A-Za-z0-9]{4,16}$/;

function CodeEntry({ initial = "", error }: { initial?: string; error?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initial);
  const [fieldError, setFieldError] = useState(error ?? "");

  return (
    <form
      className={`${cardClass} p-6 md:p-8 space-y-5`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const value = code.trim().toUpperCase();
        if (!CODE_RE.test(value)) {
          setFieldError("Enter the 8-character code from your invite");
          return;
        }
        router.push(`/business/join?code=${encodeURIComponent(value)}`);
      }}
    >
      <Field id="join-code" label="Invite code" required error={fieldError} hint="It's in the message from your company.">
        <TextInput
          id="join-code"
          value={code}
          error={fieldError}
          hasHint
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={16}
          placeholder="e.g. 7KQ4MZ2P"
          className="text-center text-2xl font-mono tracking-[0.3em] uppercase"
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setFieldError("");
          }}
        />
      </Field>
      <button type="submit" className={`${primaryButtonClass} w-full`}>
        Check invite
      </button>
    </form>
  );
}

function JoinContent() {
  const searchParams = useSearchParams();
  const code = (searchParams.get("code") || "").trim().toUpperCase();
  const [preview, setPreview] = useState<CompanyInvitePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!code) {
      setPreview(null);
      setError("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    previewInvite(code)
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setPreview(null);
          setError(errorMessage(err, "We couldn't find that invite."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!code) {
    return (
      <div className="max-w-md mx-auto">
        <Header title="Join your company" subtitle="Sign up in the app with the work email your company listed and you're added automatically. Got a code by SMS? Enter it here." />
        <CodeEntry />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center gap-2 text-gray-500 dark:text-gray-400" role="status">
        <Spinner /> Checking your invite…
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="max-w-md mx-auto space-y-6">
        <Header title="Invite not found" subtitle="Check the code and try again, or ask your company admin for a new invite." />
        <Alert tone="error">{error || "We couldn't find that invite."}</Alert>
        <CodeEntry initial={code} />
      </div>
    );
  }

  const expiresAt = parseApiDate(preview.expiresAt);
  const statusNote =
    preview.status === "ACCEPTED"
      ? "This invite has already been used. Ask your company admin for a new one."
      : preview.status === "REVOKED"
        ? "This invite was cancelled by your company."
        : preview.status === "EXPIRED" || (expiresAt && expiresAt < new Date())
          ? "This invite has expired. Ask your company admin to resend it."
          : "This invite is no longer valid.";

  return (
    <div className="max-w-3xl mx-auto">
      <Header
        title={
          <>
            Join <span className="text-[#57370D] dark:text-[#E8B26A]">{preview.companyName}</span> on ShareDrive
          </>
        }
        subtitle={
          preview.invitedName
            ? `Hi ${preview.invitedName}, your company helps pay for your rides.`
            : "Your company helps pay for your rides."
        }
      />

      <div className={`${cardClass} p-6 md:p-10`}>
        {!preview.valid && (
          <Alert tone="warning" title="Invite not valid" className="mb-6">
            {statusNote}
          </Alert>
        )}

        <dl className="grid sm:grid-cols-3 gap-4 mb-8 text-sm">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Company</dt>
            <dd className="font-semibold dark:text-white">{preview.companyName}</dd>
          </div>
          {preview.maskedEmail && (
            <div>
              <dt className="text-gray-500 dark:text-gray-400">Sign up with</dt>
              <dd className="font-semibold dark:text-white break-all">{preview.maskedEmail}</dd>
            </div>
          )}
          {(!preview.valid || expiresAt) && (
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{preview.valid ? "Valid until" : "Status"}</dt>
              <dd className="font-semibold dark:text-white">
                {preview.valid ? formatDate(preview.expiresAt) : preview.status.toLowerCase()}
              </dd>
            </div>
          )}
        </dl>

        {preview.valid && preview.maskedEmail && (
          <>
            <h2 className="font-bold text-lg mb-3 dark:text-white">How to join</h2>
            <ol className="list-decimal pl-5 space-y-2 text-gray-700 dark:text-gray-300 mb-8">
              <li>
                Open ShareDrive and sign up with your work email, <strong className="break-all">{preview.maskedEmail}</strong>.
              </li>
              <li>Verify that email. We add you to {preview.companyName} automatically; there&apos;s no code to type.</li>
              <li>When you book, choose &ldquo;Pay with company&rdquo;.</li>
            </ol>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Already on ShareDrive with another email? Change it to your work email in your profile, then verify it.
            </p>
            <a
              href={`${WEB_APP_URL}/?companyInvite=${encodeURIComponent(preview.code)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${primaryButtonClass} w-full sm:w-auto mb-10`}
            >
              Open in web app
            </a>
          </>
        )}

        {preview.valid && !preview.maskedEmail && (
          <>
            <div className="text-center rounded-2xl bg-[#57370D]/5 dark:bg-[#E8B26A]/10 border border-[#57370D]/15 dark:border-[#E8B26A]/25 p-6 mb-8">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Your company code</p>
              <p
                className="font-mono text-4xl md:text-5xl font-extrabold tracking-[0.25em] text-[#57370D] dark:text-[#E8B26A] break-all"
                aria-label={`Code ${preview.code.split("").join(" ")}`}
              >
                {preview.code}
              </p>
              <div className="mt-4">
                <CopyButton text={preview.code} label="Copy code" />
              </div>
            </div>

            <h2 className="font-bold text-lg mb-3 dark:text-white">How to join</h2>
            <ol className="list-decimal pl-5 space-y-2 text-gray-700 dark:text-gray-300 mb-8">
              <li>Open the ShareDrive app (or the web app) and sign in, or create an account.</li>
              <li>
                Go to <strong>Account → My company</strong>.
              </li>
              <li>Enter the code above and confirm.</li>
              <li>When booking, switch on &ldquo;Pay with company&rdquo;.</li>
            </ol>

            <a
              href={`${WEB_APP_URL}/?companyInvite=${encodeURIComponent(preview.code)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${primaryButtonClass} w-full sm:w-auto mb-10`}
            >
              Open in web app
            </a>
          </>
        )}

        <div className="border-t border-gray-200 dark:border-gray-800 pt-8">
          <h2 className="font-bold text-lg mb-4 dark:text-white">Get ShareDrive</h2>
          <GetApp />
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Wrong code?{" "}
        <Link href="/business/join" className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline">
          Enter a different code
        </Link>
      </p>
    </div>
  );
}

function Header({ title, subtitle }: { title: React.ReactNode; subtitle: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
      <h1 className="text-3xl md:text-5xl font-extrabold mb-4">{title}</h1>
      <p className="text-lg text-gray-600 dark:text-gray-400">{subtitle}</p>
    </motion.div>
  );
}

export default function BusinessJoinPage() {
  return (
    <main className="bg-white dark:bg-[#0f0f0f] text-gray-900 dark:text-gray-100 min-h-screen pt-20">
      <section className="py-16 px-6 relative">
        <div className="absolute inset-0 bg-[#57370D]/5 dark:bg-transparent -z-10" />
        <Suspense
          fallback={
            <div className="py-24 flex justify-center items-center gap-2 text-gray-500 dark:text-gray-400">
              <Spinner /> Loading…
            </div>
          }
        >
          <JoinContent />
        </Suspense>
      </section>
    </main>
  );
}
