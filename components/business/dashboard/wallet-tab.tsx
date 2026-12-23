"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FUNDING_PROVIDER_KEY,
  errorMessage,
  formatDate,
  formatNaira,
  fundCompanyWallet,
  getWalletTransactions,
  type CompanyWallet,
  type MyCompany,
  type WalletTransactionPage,
} from "@/lib/businessApi";
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  Pagination,
  SelectInput,
  Spinner,
  TextInput,
  cardClass,
  primaryButtonClass,
  tableClass,
  tdClass,
  thClass,
} from "../ui";

const PROVIDERS = [
  { value: "flutterwave", label: "Flutterwave" },
  { value: "paystack", label: "Paystack" },
];

const MIN_AMOUNT = 100;
const PAGE_SIZE = 10;

function pickCheckoutUrl(data: Record<string, unknown> | null): string | null {
  if (!data) return null;
  const nested = (data.data && typeof data.data === "object" ? data.data : {}) as Record<string, unknown>;
  for (const key of ["checkoutUrl", "paymentLink", "authorizationUrl", "authorization_url", "link"]) {
    const v = data[key] ?? nested[key];
    if (typeof v === "string" && v.startsWith("http")) return v;
  }
  return null;
}

function isCredit(type?: string) {
  return (type || "").toUpperCase().includes("CREDIT");
}

export function WalletTab({
  my,
  wallet,
  walletLoading,
  walletError,
  refreshKey,
  fundingNotice,
}: {
  my: MyCompany;
  wallet: CompanyWallet | null;
  walletLoading: boolean;
  walletError: string;
  refreshKey: number;
  fundingNotice: React.ReactNode;
}) {
  const companyId = my.company.id;
  const fundingBlocked = my.company.status === "REJECTED";

  const [amount, setAmount] = useState("");
  const [provider, setProvider] = useState("flutterwave");
  const [amountError, setAmountError] = useState("");
  const [fundError, setFundError] = useState("");
  const [funding, setFunding] = useState(false);

  const [page, setPage] = useState(0);
  const [txns, setTxns] = useState<WalletTransactionPage | null>(null);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState("");

  const loadTxns = useCallback(
    async (p: number) => {
      setTxLoading(true);
      setTxError("");
      try {
        setTxns(await getWalletTransactions(companyId, p, PAGE_SIZE));
      } catch (err) {
        setTxError(errorMessage(err, "Couldn't load wallet history."));
      } finally {
        setTxLoading(false);
      }
    },
    [companyId]
  );

  useEffect(() => {
    loadTxns(page);
  }, [loadTxns, page, refreshKey]);

  const handleFund = async (e: React.FormEvent) => {
    e.preventDefault();
    setFundError("");
    const value = Number(amount);
    if (!amount || Number.isNaN(value) || value < MIN_AMOUNT) {
      setAmountError(`Enter at least ${formatNaira(MIN_AMOUNT)}`);
      return;
    }
    setFunding(true);
    try {
      try {
        window.sessionStorage.setItem(FUNDING_PROVIDER_KEY, provider);
      } catch {
        // ignore; the return handler guesses the provider from the query params
      }
      const data = await fundCompanyWallet(companyId, {
        amount: value,
        provider,
        currency: "NGN",
        checkout_mode: "payment_link",
        redirect_url: `${window.location.origin}/business/dashboard?funding=1`,
        payment_options: "card,banktransfer",
      });
      const url = pickCheckoutUrl(data);
      if (!url) throw new Error("The payment provider didn't return a checkout link. Please try again.");
      window.location.href = url;
    } catch (err) {
      setFundError(errorMessage(err, "Couldn't start the payment."));
      setFunding(false);
    }
  };

  return (
    <div className="space-y-6">
      {fundingNotice}
      {walletError && <Alert tone="error">{walletError}</Alert>}

      <div className="grid lg:grid-cols-5 gap-6">
        <div className={`${cardClass} p-6 lg:col-span-2 bg-gradient-to-br from-[#57370D] to-[#3d2609] dark:from-[#2a1c08] dark:to-[#1a1206] text-white border-0`}>
          <p className="text-sm text-white/70">Company wallet balance</p>
          <p className="mt-2 text-4xl font-extrabold">
            {walletLoading && !wallet ? <Spinner className="w-6 h-6" /> : formatNaira(wallet?.balance ?? my.walletBalance)}
          </p>
          {wallet && (
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-white/70">Available</dt>
                <dd className="font-semibold">{formatNaira(wallet.availableBalance)}</dd>
              </div>
              <div>
                <dt className="text-white/70">Spent this month</dt>
                <dd className="font-semibold">{formatNaira(wallet.spentThisMonth)}</dd>
              </div>
            </dl>
          )}
        </div>

        <form onSubmit={handleFund} noValidate className={`${cardClass} p-6 lg:col-span-3`}>
          <h2 className="font-bold text-lg mb-4 dark:text-white">Fund wallet</h2>
          {fundingBlocked ? (
            <Alert tone="warning">Funding isn&apos;t available because your company registration wasn&apos;t approved.</Alert>
          ) : (
            <fieldset disabled={funding} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field id="fund-amount" label="Amount (₦)" required error={amountError}>
                  <TextInput
                    id="fund-amount"
                    type="number"
                    inputMode="decimal"
                    min={MIN_AMOUNT}
                    step="100"
                    placeholder="50000"
                    value={amount}
                    error={amountError}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setAmountError("");
                    }}
                  />
                </Field>
                <Field id="fund-provider" label="Pay with">
                  <SelectInput id="fund-provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
                    {PROVIDERS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                {[20000, 50000, 100000, 250000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setAmount(String(v));
                      setAmountError("");
                    }}
                    className="px-3 py-1.5 rounded-lg text-sm border border-gray-300 dark:border-gray-700 hover:border-[#57370D] dark:hover:border-[#E8B26A] dark:text-gray-200"
                  >
                    {formatNaira(v)}
                  </button>
                ))}
              </div>
              {fundError && <Alert tone="error">{fundError}</Alert>}
              <button type="submit" className={`${primaryButtonClass} w-full sm:w-auto`}>
                {funding && <Spinner />}
                {funding ? "Redirecting to checkout…" : "Continue to payment"}
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                You&apos;ll pay by card or bank transfer on the provider&apos;s secure page, then come back here.
              </p>
            </fieldset>
          )}
        </form>
      </div>

      <div className={`${cardClass} overflow-hidden`}>
        <div className="px-6 py-4 flex items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-bold text-lg dark:text-white">Wallet history</h2>
          {txLoading && <Spinner className="w-4 h-4 text-gray-400" />}
        </div>
        {txError && <Alert tone="error" className="m-4">{txError}</Alert>}
        {!txError && txns && txns.content.length === 0 && (
          <EmptyState title="No transactions yet">Fund your wallet to get started.</EmptyState>
        )}
        {txns && txns.content.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Date</th>
                  <th scope="col" className={thClass}>Description</th>
                  <th scope="col" className={thClass}>Reference</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={`${thClass} text-right`}>Amount</th>
                  <th scope="col" className={`${thClass} text-right`}>Balance after</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {txns.content.map((t) => (
                  <tr key={t.id}>
                    <td className={`${tdClass} whitespace-nowrap`}>{formatDate(t.createdAt, true)}</td>
                    <td className={tdClass}>
                      <span className="font-medium text-gray-900 dark:text-white">{t.narration || "—"}</span>
                    </td>
                    <td className={`${tdClass} font-mono text-xs break-all max-w-[12rem]`}>{t.reference}</td>
                    <td className={tdClass}>
                      <Badge tone={/success|complete/i.test(t.status || "") ? "green" : /fail|revers/i.test(t.status || "") ? "red" : "gray"}>
                        {(t.status || "—").toLowerCase()}
                      </Badge>
                    </td>
                    <td
                      className={`${tdClass} text-right whitespace-nowrap font-semibold ${
                        isCredit(t.type) ? "text-green-700 dark:text-green-400" : "text-gray-900 dark:text-white"
                      }`}
                    >
                      {isCredit(t.type) ? "+" : "−"}
                      {formatNaira(Math.abs(Number(t.amount)))}
                    </td>
                    <td className={`${tdClass} text-right whitespace-nowrap`}>{formatNaira(t.postBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {txns && <Pagination page={txns.page} totalPages={txns.totalPages} onChange={setPage} disabled={txLoading} />}
      </div>
    </div>
  );
}
