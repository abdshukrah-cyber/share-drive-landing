"use client";

import { useEffect, useMemo, useState } from "react";
import { GetApp, WEB_APP_URL } from "@/components/get-app";

// Same app-link setup as the payment callback: the ShareDrive app handles
// verified https links to https://sharedrive.ng/invite (Android App Links /
// iOS Universal Links). Browsers don't hand same-site navigations to the app,
// so on Android we target it explicitly with an intent:// URL.
const APP_PACKAGE = "com.maoltech.sharedrive";
const APP_LINK_HOST = "sharedrive.ng";
const CODE_PATTERN = /^[A-Z0-9]{4,20}$/;

function readCode(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get("code") ?? params.get("ref") ?? "").trim().toUpperCase();
  return CODE_PATTERN.test(raw) ? raw : "";
}

export function InviteClient() {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);

  useEffect(() => {
    setCode(readCode());
    setIsAndroid(/Android/i.test(navigator.userAgent));
  }, []);

  const webSignupUrl = useMemo(
    () => (code ? `${WEB_APP_URL}/?ref=${encodeURIComponent(code)}` : WEB_APP_URL),
    [code],
  );

  const androidIntentUrl = useMemo(() => {
    const fallback = encodeURIComponent(webSignupUrl);
    return `intent://${APP_LINK_HOST}/invite?code=${encodeURIComponent(code)}#Intent;scheme=https;package=${APP_PACKAGE};S.browser_fallback_url=${fallback};end`;
  }, [code, webSignupUrl]);

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (insecure context / permissions); the code is still visible.
    }
  };

  return (
    <main className="min-h-screen bg-white pt-24 text-gray-950 dark:bg-[#0f0f0f] dark:text-white">
      <section className="px-6 py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-12">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-[#57370D] dark:bg-[#E8B26A]/10 dark:text-[#E8B26A]">
              You&apos;re invited
            </div>
            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                A friend invited you to ShareDrive
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
                Share rides across Lagos and split the cost. Sign up with your
                friend&apos;s code and you&apos;ll both get a reward after your
                first completed ride.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:pt-4">
              {isAndroid && code ? (
                <a
                  href={androidIntentUrl}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#57370D] px-6 py-3 text-base font-bold text-white shadow-lg shadow-[#57370D]/20 transition hover:bg-[#3d2609] focus:outline-none focus:ring-4 focus:ring-[#E8B26A]/40"
                >
                  Open in ShareDrive
                </a>
              ) : null}
              <a
                href={webSignupUrl}
                className={`inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-3 text-base font-semibold transition ${
                  isAndroid && code
                    ? "border border-gray-200 text-gray-800 hover:border-[#57370D]/40 hover:text-[#57370D] dark:border-gray-800 dark:text-gray-200 dark:hover:border-[#E8B26A]/40 dark:hover:text-[#E8B26A]"
                    : "bg-[#57370D] font-bold text-white shadow-lg shadow-[#57370D]/20 hover:bg-[#3d2609]"
                }`}
              >
                Sign up on the web
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 shadow-xl shadow-gray-950/5 dark:border-gray-800 dark:bg-[#171717] dark:shadow-black/30 sm:p-8">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Your friend&apos;s referral code
            </p>
            {code ? (
              <>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <span className="font-mono text-3xl font-extrabold tracking-widest sm:text-4xl">
                    {code}
                  </span>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold transition hover:border-[#57370D]/40 hover:text-[#57370D] dark:border-gray-700 dark:hover:text-[#E8B26A]"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  Installing the app? Enter this code in the &ldquo;Referral
                  code&rdquo; field when you sign up, or later under Account
                  &rsaquo; Invite a friend &rsaquo; &ldquo;Were you
                  invited?&rdquo; before your first ride.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                This invite link is missing its code. Ask your friend to share
                it again from the ShareDrive app.
              </p>
            )}
            <div className="mt-8 border-t border-gray-200 pt-6 dark:border-gray-800">
              <GetApp />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
