"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { WEB_APP_URL } from "@/components/get-app";
import {
  FUNDING_PROVIDER_KEY,
  clearSession,
  createCompany,
  describeContribution,
  errorMessage,
  formatNaira,
  getCachedUser,
  getCompanyWallet,
  getMyCompany,
  getToken,
  verifyCompanyFunding,
  type BusinessUser,
  type CompanyWallet,
  type MyCompany,
} from "@/lib/businessApi";
import {
  CompanyFields,
  emptyCompanyForm,
  formToCompanyRequest,
  validateCompanyForm,
  type CompanyFormErrors,
  type CompanyFormValues,
} from "@/components/business/company-fields";
import { Alert, Badge, Spinner, cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/business/ui";
import { OverviewTab, StatusBanner } from "@/components/business/dashboard/overview-tab";
import { WalletTab } from "@/components/business/dashboard/wallet-tab";
import { StaffTab } from "@/components/business/dashboard/staff-tab";
import { InvitesTab } from "@/components/business/dashboard/invites-tab";
import { RidesTab } from "@/components/business/dashboard/rides-tab";
import { PolicyTab } from "@/components/business/dashboard/policy-tab";
import { ProfileTab } from "@/components/business/dashboard/profile-tab";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "wallet", label: "Wallet" },
  { id: "policy", label: "What you pay" },
  { id: "invites", label: "Add staff" },
  { id: "staff", label: "Staff" },
  { id: "rides", label: "Rides" },
  { id: "company", label: "Company profile" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const statusLabel = {
  PENDING_APPROVAL: { text: "Pending approval", tone: "amber" },
  ACTIVE: { text: "Active", tone: "green" },
  SUSPENDED: { text: "Suspended", tone: "red" },
  REJECTED: { text: "Rejected", tone: "red" },
} as const;

type Phase = "loading" | "no-company" | "ready" | "error";

interface Notice {
  tone: "success" | "warning" | "error" | "info";
  title: string;
  body?: string;
}

// Provider-specific return params. Each provider appends its own reference to redirect_url.
function readFundingReturn(params: URLSearchParams) {
  const reference =
    params.get("tx_ref") || params.get("reference") || params.get("trxref") || params.get("paymentReference") || "";
  const transactionId = params.get("transaction_id") || "";
  let provider = "";
  try {
    provider = window.sessionStorage.getItem(FUNDING_PROVIDER_KEY) || "";
  } catch {
    provider = "";
  }
  if (!provider) {
    if (params.get("tx_ref") || params.get("transaction_id")) provider = "flutterwave";
    else if (params.get("trxref") || params.get("reference")) provider = "paystack";
    else if (params.get("paymentReference")) provider = "monnify";
  }
  return { reference, transactionId, provider, status: (params.get("status") || "").toLowerCase() };
}

function RegisterCompanyCard({ user, onCreated }: { user: BusinessUser | null; onCreated: () => void }) {
  const [values, setValues] = useState<CompanyFormValues>(() => ({
    ...emptyCompanyForm,
    contactEmail: user?.email ?? "",
    contactPhone: user?.phoneNumber ?? "",
  }));
  const [errors, setErrors] = useState<CompanyFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const errs = validateCompanyForm(values);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setSubmitting(true);
    try {
      await createCompany(formToCompanyRequest(values));
      onCreated();
    } catch (err) {
      setFormError(errorMessage(err, "Couldn't register your company."));
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-extrabold mb-3">
          Register your <span className="text-[#57370D] dark:text-[#E8B26A]">company</span>
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          {user?.firstName ? `Hi ${user.firstName}, you` : "You"}&apos;re signed in but not part of a company yet. Register
          one and you&apos;ll be its owner.
        </p>
      </div>
      <form onSubmit={submit} noValidate className={`${cardClass} p-6 md:p-10`}>
        <fieldset disabled={submitting} className="space-y-6">
          <CompanyFields
            idPrefix="new-company"
            values={values}
            errors={errors}
            onChange={(field, value) => {
              setValues((p) => ({ ...p, [field]: value }));
              setErrors((p) => ({ ...p, [field]: undefined }));
            }}
          />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            By registering you agree to the{" "}
            <Link href="/terms" target="_blank" className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline">
              Terms of Service
            </Link>{" "}
            on behalf of your company.
          </p>
          {formError && <Alert tone="error">{formError}</Alert>}
          <button type="submit" className={`${primaryButtonClass} w-full`}>
            {submitting && <Spinner />}
            {submitting ? "Registering…" : "Register company"}
          </button>
        </fieldset>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Does your employer use ShareDrive?{" "}
        <Link href="/business/join" className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline">
          Join your company instead
        </Link>
      </p>
    </div>
  );
}

function StaffView({ my }: { my: MyCompany }) {
  const m = my.membership;
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className={`${cardClass} p-6 md:p-8`}>
        <p className="text-sm text-gray-500 dark:text-gray-400">You ride with</p>
        <h1 className="text-3xl font-extrabold mt-1 mb-4">{my.company.name}</h1>
        <p className="text-gray-700 dark:text-gray-300 mb-6">
          The business dashboard is for company owners and admins. To book rides on your company account, open the
          ShareDrive app and switch on <strong>&ldquo;Pay with company&rdquo;</strong> when booking.
        </p>
        <dl className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Your company pays</dt>
            <dd className="font-semibold">{describeContribution(m.effectiveContribution)}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Monthly budget</dt>
            <dd className="font-semibold">{m.effectiveMonthlyBudget != null ? formatNaira(m.effectiveMonthlyBudget) : "Unlimited"}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Spent this month</dt>
            <dd className="font-semibold">{formatNaira(m.spentThisMonth)}</dd>
          </div>
        </dl>
        {!my.canBookCompanyRides && my.companyRidesUnavailableReason && (
          <Alert tone="warning" className="mb-6">
            {my.companyRidesUnavailableReason}
          </Alert>
        )}
        <a href={WEB_APP_URL} target="_blank" rel="noopener noreferrer" className={primaryButtonClass}>
          Open the ShareDrive app
        </a>
      </div>
    </div>
  );
}

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phase, setPhase] = useState<Phase>("loading");
  const [loadError, setLoadError] = useState("");
  const [my, setMy] = useState<MyCompany | null>(null);
  const [user, setUser] = useState<BusinessUser | null>(null);
  const [tab, setTab] = useState<TabId>("overview");
  const [wallet, setWallet] = useState<CompanyWallet | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletRefreshKey, setWalletRefreshKey] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [fundingNotice, setFundingNotice] = useState<Notice | null>(null);
  const fundingHandled = useRef(false);

  const loadCompany = useCallback(async () => {
    setLoadError("");
    try {
      const data = await getMyCompany();
      if (!data) {
        setMy(null);
        setPhase("no-company");
      } else {
        setMy(data);
        setPhase("ready");
      }
      return data;
    } catch (err) {
      setLoadError(errorMessage(err, "Couldn't load your company."));
      setPhase("error");
      return null;
    }
  }, []);

  const loadWallet = useCallback(async (companyId: string) => {
    setWalletLoading(true);
    setWalletError("");
    try {
      setWallet(await getCompanyWallet(companyId));
    } catch (err) {
      setWalletError(errorMessage(err, "Couldn't load the wallet balance."));
    } finally {
      setWalletLoading(false);
    }
  }, []);

  // Guard + initial load
  useEffect(() => {
    if (!getToken()) {
      router.replace("/business/login");
      return;
    }
    setUser(getCachedUser());
    loadCompany();
  }, [loadCompany, router]);

  const isManager = my?.membership.role === "OWNER" || my?.membership.role === "ADMIN";
  const companyId = my?.company.id;

  useEffect(() => {
    if (companyId && isManager) loadWallet(companyId);
  }, [companyId, isManager, loadWallet]);

  // One-off query flags: welcome after registration, and the return from a funding checkout.
  useEffect(() => {
    if (phase !== "ready" || !my || fundingHandled.current) return;
    const welcome = searchParams.get("welcome") === "1";
    const funding = searchParams.get("funding") === "1";
    if (!welcome && !funding) return;
    fundingHandled.current = true;

    if (welcome) {
      setNotice({
        tone: "success",
        title: `Welcome to ShareDrive for Business, ${my.company.name}!`,
        body: "We've emailed you a confirmation. Fund your wallet and upload your staff list while we review your company.",
      });
    }

    const finish = () => {
      try {
        window.sessionStorage.removeItem(FUNDING_PROVIDER_KEY);
      } catch {
        // ignore
      }
      router.replace("/business/dashboard", { scroll: false });
    };

    if (!funding) {
      finish();
      return;
    }

    setTab("wallet");
    const { reference, transactionId, provider, status } = readFundingReturn(new URLSearchParams(searchParams.toString()));
    if (status === "cancelled" || (!reference && !transactionId)) {
      setFundingNotice({ tone: "warning", title: "Payment was not completed", body: "No money was taken. You can try again below." });
      finish();
      return;
    }
    if (!provider) {
      setFundingNotice({
        tone: "info",
        title: "Checking your payment",
        body: "Your wallet will update automatically once the provider confirms it.",
      });
      finish();
      return;
    }

    setFundingNotice({ tone: "info", title: "Confirming your payment…" });
    verifyCompanyFunding(my.company.id, {
      provider,
      ...(reference ? { reference } : {}),
      ...(transactionId ? { transaction_id: transactionId } : {}),
    })
      .then(() => {
        setFundingNotice({ tone: "success", title: "Payment received", body: "Your company wallet will update shortly." });
      })
      .catch(() => {
        // Bank transfers are often still settling when the checkout closes; that's not a failed payment.
        setFundingNotice({
          tone: "warning",
          title: "We haven't confirmed this payment yet",
          body: "Your wallet will update automatically once the provider confirms it.",
        });
      })
      .finally(() => {
        loadWallet(my.company.id);
        setWalletRefreshKey((k) => k + 1);
        finish();
      });
  }, [phase, my, searchParams, router, loadWallet]);

  const signOut = () => {
    clearSession();
    router.replace("/business/login");
  };

  if (phase === "loading") {
    return (
      <div className="py-32 flex justify-center items-center gap-2 text-gray-500 dark:text-gray-400" role="status">
        <Spinner /> Loading your company…
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="max-w-md mx-auto py-24 px-6 space-y-4 text-center">
        <Alert tone="error">{loadError}</Alert>
        <div className="flex justify-center gap-3">
          <button type="button" className={primaryButtonClass} onClick={() => { setPhase("loading"); loadCompany(); }}>
            Try again
          </button>
          <button type="button" className={secondaryButtonClass} onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const topBar = (
    <div className="flex items-center justify-end gap-3 mb-6 text-sm">
      {user && (
        <span className="text-gray-500 dark:text-gray-400 truncate">
          Signed in as {user.email || [user.firstName, user.lastName].filter(Boolean).join(" ")}
        </span>
      )}
      <button type="button" onClick={signOut} className={secondaryButtonClass}>
        Sign out
      </button>
    </div>
  );

  if (phase === "no-company") {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {topBar}
        <RegisterCompanyCard
          user={user}
          onCreated={() => {
            setPhase("loading");
            loadCompany().then((data) => {
              if (data)
                setNotice({
                  tone: "success",
                  title: `${data.company.name} is registered`,
                  body: "We'll review it shortly. Meanwhile you can fund your wallet and upload your staff list.",
                });
            });
          }}
        />
      </div>
    );
  }

  if (!my) return null;

  if (!isManager) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {topBar}
        <StaffView my={my} />
      </div>
    );
  }

  const status = statusLabel[my.company.status];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="min-w-0">
          <p className="text-sm text-gray-500 dark:text-gray-400">ShareDrive for Business</p>
          <h1 className="text-2xl md:text-3xl font-extrabold truncate">{my.company.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={status.tone}>{status.text}</Badge>
            <Badge tone="brown">You: {my.membership.role.toLowerCase()}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user?.email && <span className="text-gray-500 dark:text-gray-400 truncate hidden sm:inline">{user.email}</span>}
          <button type="button" onClick={signOut} className={secondaryButtonClass}>
            Sign out
          </button>
        </div>
      </div>

      {notice && (
        <Alert tone={notice.tone} title={notice.title} className="mb-6">
          {notice.body}
        </Alert>
      )}

      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-800 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? "border-[#57370D] text-[#57370D] dark:border-[#E8B26A] dark:text-[#E8B26A]"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "overview" && (
          <OverviewTab
            my={my}
            wallet={wallet}
            walletLoading={walletLoading}
            walletError={walletError}
            onNavigate={(t) => setTab(t as TabId)}
          />
        )}
        {tab === "wallet" && (
          <div className="space-y-6">
            <StatusBanner my={my} />
            <WalletTab
              my={my}
              wallet={wallet}
              walletLoading={walletLoading}
              walletError={walletError}
              refreshKey={walletRefreshKey}
              fundingNotice={
                fundingNotice && (
                  <Alert tone={fundingNotice.tone} title={fundingNotice.title}>
                    {fundingNotice.body}
                  </Alert>
                )
              }
            />
          </div>
        )}
        {tab === "staff" && <StaffTab my={my} onChanged={loadCompany} />}
        {tab === "invites" && <InvitesTab my={my} />}
        {tab === "rides" && <RidesTab my={my} />}
        {tab === "policy" && (
          <PolicyTab
            my={my}
            onSaved={(company) => setMy((prev) => (prev ? { ...prev, company: { ...prev.company, ...company } } : prev))}
          />
        )}
        {tab === "company" && (
          <ProfileTab
            my={my}
            onSaved={(company) => setMy((prev) => (prev ? { ...prev, company: { ...prev.company, ...company } } : prev))}
          />
        )}
      </div>
    </div>
  );
}
