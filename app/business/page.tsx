"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ApiError,
  PASSWORD_HINT,
  PASSWORD_RULE,
  errorMessage,
  getToken,
  registerCompany,
} from "@/lib/businessApi";
import {
  CompanyFields,
  emptyCompanyForm,
  formToCompanyRequest,
  validateCompanyForm,
  type CompanyFormErrors,
  type CompanyFormValues,
} from "@/components/business/company-fields";
import { isValidEmail } from "@/lib/staffList";
import { Alert, Field, Spinner, TextInput, cardClass, primaryButtonClass } from "@/components/business/ui";

const benefits = [
  {
    title: "A business rate, negotiated with us",
    body: "We agree a discount for your company and apply it to every staff ride automatically. No codes, no claims.",
    icon: "M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z",
  },
  {
    title: "You choose what you pay",
    body: "Cover the full fare, a percentage, or a fixed amount per ride, with a monthly limit per person if you want one. Staff pay the rest.",
    icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    title: "One prepaid company wallet",
    body: "Top up by card or bank transfer. Staff rides come out of one balance, and cancelled rides go straight back in.",
    icon: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
  },
  {
    title: "Ride reports",
    body: "See who rode, where, when and what it cost, filtered by staff member and date range.",
    icon: "M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
];

const steps = [
  { title: "Register", body: "Tell us about your company and create the owner account below." },
  { title: "We approve & set your rate", body: "Our team reviews your company and agrees your business rate." },
  { title: "Fund your wallet", body: "Top up the company wallet from your business dashboard." },
  { title: "Upload your staff list", body: "Add your team's work emails from a CSV or Excel file, and choose how much of each fare you pay." },
  { title: "Staff ride", body: "Anyone who signs up with a listed email can choose “Pay with company” when booking. You see every ride." },
];

interface OwnerValues {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

type OwnerErrors = Partial<Record<keyof OwnerValues, string>>;

const emptyOwner: OwnerValues = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

function validateOwner(v: OwnerValues): OwnerErrors {
  const e: OwnerErrors = {};
  if (!v.firstName.trim()) e.firstName = "First name is required";
  if (!v.lastName.trim()) e.lastName = "Last name is required";
  if (!v.email.trim()) e.email = "Email is required";
  else if (!isValidEmail(v.email)) e.email = "Enter a valid email address";
  if (!v.password) e.password = "Password is required";
  else if (!PASSWORD_RULE.test(v.password)) e.password = PASSWORD_HINT;
  if (v.confirmPassword !== v.password) e.confirmPassword = "Passwords don't match";
  if (!v.acceptTerms) e.acceptTerms = "Please accept the terms to continue";
  return e;
}

export default function BusinessPage() {
  const router = useRouter();
  const [company, setCompany] = useState<CompanyFormValues>(emptyCompanyForm);
  const [companyErrors, setCompanyErrors] = useState<CompanyFormErrors>({});
  const [owner, setOwner] = useState<OwnerValues>(emptyOwner);
  const [ownerErrors, setOwnerErrors] = useState<OwnerErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(!!getToken());
  }, []);

  const setOwnerField = <K extends keyof OwnerValues>(field: K, value: OwnerValues[K]) => {
    setOwner((prev) => ({ ...prev, [field]: value }));
    setOwnerErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setAccountExists(false);

    const cErrors = validateCompanyForm(company);
    const oErrors = validateOwner(owner);
    setCompanyErrors(cErrors);
    setOwnerErrors(oErrors);
    if (Object.values(cErrors).some(Boolean) || Object.values(oErrors).some(Boolean)) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      let timeZone: string | undefined;
      try {
        timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        timeZone = undefined;
      }
      await registerCompany({
        company: formToCompanyRequest(company),
        firstName: owner.firstName.trim(),
        lastName: owner.lastName.trim(),
        email: owner.email.trim(),
        phoneNumber: owner.phoneNumber.trim() || null,
        password: owner.password,
        timeZone,
      });
      router.push("/business/dashboard?welcome=1");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.errorCode === "ACCOUNT_EXISTS") {
        setAccountExists(true);
      } else {
        setFormError(errorMessage(err, "We couldn't register your company. Please try again."));
      }
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-white dark:bg-[#0f0f0f] text-gray-900 dark:text-gray-100 min-h-screen pt-20">
      {/* Hero */}
      <section className="py-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#57370D]/5 dark:bg-transparent -z-10" />
        <div className="max-w-5xl mx-auto text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block mb-6 px-4 py-1.5 rounded-full bg-[#57370D]/10 dark:bg-[#E8B26A]/15 text-[#57370D] dark:text-[#E8B26A] text-sm font-semibold"
          >
            ShareDrive for Business
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight"
          >
            Company rides, <span className="text-[#57370D] dark:text-[#E8B26A]">one bill.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-10"
          >
            Get your team to work on shared rides across Lagos. They book in the ShareDrive app, you pay from one
            prepaid company wallet: the full fare, or just the part you choose.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <a href="#register" className={`${primaryButtonClass} px-8 py-4 text-lg`}>
              Register your company
            </a>
            <Link
              href={signedIn ? "/business/dashboard" : "/business/login"}
              className="inline-flex items-center justify-center px-8 py-4 rounded-xl font-bold text-lg border-2 border-[#57370D] dark:border-[#E8B26A] text-[#57370D] dark:text-[#E8B26A] hover:bg-[#57370D]/5 dark:hover:bg-[#E8B26A]/10 transition-colors"
            >
              {signedIn ? "Go to dashboard" : "Sign in"}
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 px-6" aria-labelledby="benefits-heading">
        <div className="max-w-6xl mx-auto">
          <h2 id="benefits-heading" className="sr-only">
            Benefits
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b, i) => (
              <motion.div
                key={b.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className={`${cardClass} p-6`}
              >
                <div className="w-12 h-12 bg-[#57370D]/10 dark:bg-[#E8B26A]/20 rounded-xl flex items-center justify-center mb-4">
                  <svg
                    className="w-6 h-6 text-[#57370D] dark:text-[#E8B26A]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={b.icon} />
                  </svg>
                </div>
                <h3 className="font-bold text-lg mb-2 dark:text-white">{b.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{b.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-6 bg-gray-50 dark:bg-[#121212]" aria-labelledby="steps-heading">
        <div className="max-w-6xl mx-auto">
          <h2 id="steps-heading" className="text-3xl md:text-4xl font-extrabold text-center mb-12">
            How it <span className="text-[#57370D] dark:text-[#E8B26A]">works</span>
          </h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {steps.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="relative"
              >
                <div className="w-10 h-10 rounded-full bg-[#57370D] dark:bg-[#E8B26A] text-white dark:text-[#1a1206] font-bold flex items-center justify-center mb-4">
                  {i + 1}
                </div>
                <h3 className="font-bold mb-1 dark:text-white">{s.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{s.body}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* Registration */}
      <section id="register" className="py-20 px-6 scroll-mt-20" aria-labelledby="register-heading">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h2 id="register-heading" className="text-3xl md:text-4xl font-extrabold mb-3">
              Register your <span className="text-[#57370D] dark:text-[#E8B26A]">company</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Already on ShareDrive?{" "}
              <Link
                href="/business/login?next=register"
                className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline"
              >
                Sign in
              </Link>{" "}
              and register your company from the dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className={`${cardClass} p-6 md:p-10`}>
            <fieldset disabled={submitting} className="space-y-10">
              <div>
                <h3 className="text-xl font-bold mb-1 dark:text-white">Company details</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Fields marked * are required.</p>
                <CompanyFields
                  values={company}
                  errors={companyErrors}
                  onChange={(field, value) => {
                    setCompany((prev) => ({ ...prev, [field]: value }));
                    setCompanyErrors((prev) => ({ ...prev, [field]: undefined }));
                  }}
                />
              </div>

              <div>
                <h3 className="text-xl font-bold mb-1 dark:text-white">Your account (company owner)</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                  This creates your ShareDrive account. You&apos;ll use it to sign in to the business dashboard and
                  the app.
                </p>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field id="owner-firstName" label="First name" required error={ownerErrors.firstName}>
                    <TextInput
                      id="owner-firstName"
                      autoComplete="given-name"
                      required
                      value={owner.firstName}
                      error={ownerErrors.firstName}
                      onChange={(e) => setOwnerField("firstName", e.target.value)}
                    />
                  </Field>
                  <Field id="owner-lastName" label="Last name" required error={ownerErrors.lastName}>
                    <TextInput
                      id="owner-lastName"
                      autoComplete="family-name"
                      required
                      value={owner.lastName}
                      error={ownerErrors.lastName}
                      onChange={(e) => setOwnerField("lastName", e.target.value)}
                    />
                  </Field>
                  <Field id="owner-email" label="Email" required error={ownerErrors.email}>
                    <TextInput
                      id="owner-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={owner.email}
                      error={ownerErrors.email}
                      onChange={(e) => setOwnerField("email", e.target.value)}
                    />
                  </Field>
                  <Field id="owner-phone" label="Phone number" error={ownerErrors.phoneNumber}>
                    <TextInput
                      id="owner-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+234 801 111 1111"
                      value={owner.phoneNumber}
                      error={ownerErrors.phoneNumber}
                      onChange={(e) => setOwnerField("phoneNumber", e.target.value)}
                    />
                  </Field>
                  <Field
                    id="owner-password"
                    label="Password"
                    required
                    error={ownerErrors.password}
                    hint={PASSWORD_HINT}
                  >
                    <TextInput
                      id="owner-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      hasHint
                      value={owner.password}
                      error={ownerErrors.password}
                      onChange={(e) => setOwnerField("password", e.target.value)}
                    />
                  </Field>
                  <Field id="owner-confirm" label="Confirm password" required error={ownerErrors.confirmPassword}>
                    <TextInput
                      id="owner-confirm"
                      type="password"
                      autoComplete="new-password"
                      required
                      value={owner.confirmPassword}
                      error={ownerErrors.confirmPassword}
                      onChange={(e) => setOwnerField("confirmPassword", e.target.value)}
                    />
                  </Field>
                </div>

                <div className="mt-6">
                  <label htmlFor="owner-terms" className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      id="owner-terms"
                      type="checkbox"
                      checked={owner.acceptTerms}
                      onChange={(e) => setOwnerField("acceptTerms", e.target.checked)}
                      aria-invalid={ownerErrors.acceptTerms ? true : undefined}
                      aria-describedby={ownerErrors.acceptTerms ? "owner-terms-error" : undefined}
                      className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-[#57370D] dark:accent-[#E8B26A]"
                    />
                    <span>
                      I agree to the{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/privacy-policy"
                        target="_blank"
                        className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline"
                      >
                        Privacy Policy
                      </Link>{" "}
                      on behalf of my company.
                    </span>
                  </label>
                  {ownerErrors.acceptTerms && (
                    <p id="owner-terms-error" role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      {ownerErrors.acceptTerms}
                    </p>
                  )}
                </div>
              </div>

              {accountExists && (
                <Alert tone="warning" title="You already have a ShareDrive account">
                  Sign in to register your company.{" "}
                  <Link href="/business/login?next=register" className="font-semibold underline underline-offset-2">
                    Sign in to continue
                  </Link>
                </Alert>
              )}
              {formError && <Alert tone="error">{formError}</Alert>}

              <button type="submit" className={`${primaryButtonClass} w-full py-4`}>
                {submitting && <Spinner />}
                {submitting ? "Registering…" : "Register company"}
              </button>
              <p className="text-xs text-center text-gray-500 dark:text-gray-400 -mt-6">
                We review every company before staff rides can be charged. You can fund your wallet and add staff
                while we review.
              </p>
            </fieldset>
          </form>
        </div>
      </section>
    </main>
  );
}
