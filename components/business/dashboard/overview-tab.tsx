"use client";

import { describeContribution, formatDate, formatNaira, type CompanyWallet, type MyCompany } from "@/lib/businessApi";
import { Alert, Spinner, cardClass } from "../ui";

export function StatusBanner({ my }: { my: MyCompany }) {
  const { company } = my;
  if (company.status === "PENDING_APPROVAL") {
    return (
      <Alert tone="warning" title="We're reviewing your company">
        You can fund your wallet and upload your staff list now. Staff can pay with the company once you&apos;re approved. We&apos;ll email
        you as soon as you&apos;re approved.
      </Alert>
    );
  }
  if (company.status === "SUSPENDED") {
    return (
      <Alert tone="error" title="Your company account is suspended">
        Staff can&apos;t charge rides to the company and adding staff is paused. You can still fund your wallet.
        {company.statusReason && <p className="mt-1">Reason: {company.statusReason}</p>}
        <p className="mt-1">Contact support@sharedrive.ng to resolve this.</p>
      </Alert>
    );
  }
  if (company.status === "REJECTED") {
    return (
      <Alert tone="error" title="Your company registration wasn't approved">
        {company.statusReason ? <p>Reason: {company.statusReason}</p> : null}
        <p className="mt-1">Contact support@sharedrive.ng if you think this is a mistake.</p>
      </Alert>
    );
  }
  return null;
}

function Stat({ label, value, sub, loading }: { label: string; value: React.ReactNode; sub?: React.ReactNode; loading?: boolean }) {
  return (
    <div className={`${cardClass} p-5`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-gray-900 dark:text-white">
        {loading ? <Spinner className="w-5 h-5 text-gray-400" /> : value}
      </p>
      {sub && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{sub}</p>}
    </div>
  );
}

export function OverviewTab({
  my,
  wallet,
  walletLoading,
  walletError,
  onNavigate,
}: {
  my: MyCompany;
  wallet: CompanyWallet | null;
  walletLoading: boolean;
  walletError: string;
  onNavigate: (tab: string) => void;
}) {
  const { company } = my;
  const discount = company.discount;

  let rateValue: React.ReactNode = "Not set yet";
  let rateSub: React.ReactNode =
    company.status === "PENDING_APPROVAL"
      ? "We set your business rate when we approve your company."
      : "Contact us to agree a business rate.";
  if (discount?.applicable) {
    rateValue = `${discount.percentage}% off`;
    const parts: string[] = [];
    if (discount.maxDiscountPerRide > 0) parts.push(`up to ${formatNaira(discount.maxDiscountPerRide)} per ride`);
    if (discount.endsAt) parts.push(`until ${formatDate(discount.endsAt)}`);
    rateSub = parts.length ? parts.join(", ") : "on every company ride";
  } else if (discount?.active && discount.startsAt) {
    rateValue = `${discount.percentage}% off`;
    rateSub = `Starts ${formatDate(discount.startsAt)}`;
  }

  return (
    <div className="space-y-6">
      <StatusBanner my={my} />
      {walletError && <Alert tone="error">{walletError}</Alert>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Stat
          label="Your company pays"
          value={describeContribution(company.contribution)}
          sub={company.contribution && company.contribution.type !== "FULL" ? "Staff pay the rest from their own wallet" : "Staff pay nothing"}
        />
        <Stat label="Business rate" value={rateValue} sub={rateSub} />
        <Stat
          label="Wallet balance"
          loading={walletLoading && !wallet}
          value={formatNaira(wallet?.balance ?? my.walletBalance)}
          sub={
            wallet && wallet.availableBalance !== wallet.balance
              ? `${formatNaira(wallet.availableBalance)} available`
              : "Prepaid company balance"
          }
        />
        <Stat
          label="Spent this month"
          loading={walletLoading && !wallet}
          value={formatNaira(wallet?.spentThisMonth ?? 0)}
          sub="Your share of staff rides, less refunds"
        />
        <Stat
          label="Active staff"
          value={company.activeMemberCount}
          sub={
            company.defaultMonthlyBudget != null
              ? `Limit ${formatNaira(company.defaultMonthlyBudget)} each per month`
              : "No monthly limit"
          }
        />
      </div>

      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-lg mb-4 dark:text-white">Next steps</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { tab: "wallet", label: "Fund the wallet", body: "Top up by card or bank transfer." },
            { tab: "invites", label: "Add staff", body: "Upload a CSV or Excel list of work emails." },
            { tab: "policy", label: "Choose what you pay", body: "Full fare, a percentage or a fixed amount." },
            { tab: "rides", label: "View rides", body: "See company-paid rides and spend." },
          ].map((a) => (
            <button
              key={a.tab}
              type="button"
              onClick={() => onNavigate(a.tab)}
              className="text-left p-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-[#57370D] dark:hover:border-[#E8B26A] transition-colors"
            >
              <span className="block font-semibold text-[#57370D] dark:text-[#E8B26A]">{a.label} →</span>
              <span className="block text-sm text-gray-600 dark:text-gray-400 mt-1">{a.body}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
