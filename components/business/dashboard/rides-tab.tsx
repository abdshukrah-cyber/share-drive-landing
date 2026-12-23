"use client";

import { useCallback, useEffect, useState } from "react";
import {
  errorMessage,
  formatDate,
  formatNaira,
  getCompanyRides,
  getMembers,
  type CompanyMember,
  type CompanyRidePage,
  type MyCompany,
} from "@/lib/businessApi";
import {
  Alert,
  Badge,
  EmptyState,
  Pagination,
  Spinner,
  cardClass,
  compactInputClass,
  secondaryButtonClass,
  tableClass,
  tdClass,
  thClass,
} from "../ui";

const PAGE_SIZE = 20;

function statusTone(status: string) {
  if (status === "COMPLETED" || status === "DRIVER_COMPLETED") return "green" as const;
  if (status.startsWith("CANCEL")) return "gray" as const;
  if (status === "DISPUTED") return "red" as const;
  return "amber" as const;
}

interface Filters {
  memberUserId: string;
  from: string;
  to: string;
}

export function RidesTab({ my }: { my: MyCompany }) {
  const companyId = my.company.id;
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [draft, setDraft] = useState<Filters>({ memberUserId: "", from: "", to: "" });
  const [filters, setFilters] = useState<Filters>({ memberUserId: "", from: "", to: "" });
  const [filterError, setFilterError] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<CompanyRidePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMembers(companyId)
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [companyId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await getCompanyRides(companyId, {
          memberUserId: filters.memberUserId || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
          page,
          size: PAGE_SIZE,
        })
      );
    } catch (err) {
      setError(errorMessage(err, "Couldn't load rides."));
    } finally {
      setLoading(false);
    }
  }, [companyId, filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setFilterError("The start date must be before the end date");
      return;
    }
    setFilterError("");
    setPage(0);
    setFilters(draft);
  };

  const clear = () => {
    const empty = { memberUserId: "", from: "", to: "" };
    setDraft(empty);
    setFilterError("");
    setPage(0);
    setFilters(empty);
  };

  const hasFilters = !!(filters.memberUserId || filters.from || filters.to);

  return (
    <div className="space-y-4">
      <form onSubmit={apply} className={`${cardClass} p-4 md:p-6`} aria-label="Ride filters">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="rides-member" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Staff member
            </label>
            <select
              id="rides-member"
              value={draft.memberUserId}
              onChange={(e) => setDraft({ ...draft, memberUserId: e.target.value })}
              className={compactInputClass}
            >
              <option value="">Everyone</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {[m.firstName, m.lastName].filter(Boolean).join(" ") || m.email || m.phoneNumber}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rides-from" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              From
            </label>
            <input
              id="rides-from"
              type="date"
              value={draft.from}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              className={compactInputClass}
              aria-invalid={filterError ? true : undefined}
            />
          </div>
          <div>
            <label htmlFor="rides-to" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              To
            </label>
            <input
              id="rides-to"
              type="date"
              value={draft.to}
              onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              className={compactInputClass}
              aria-invalid={filterError ? true : undefined}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#57370D] hover:bg-[#3d2609] dark:bg-[#E8B26A] dark:text-[#1a1206] text-white text-sm font-semibold"
            >
              Apply
            </button>
            {hasFilters && (
              <button type="button" onClick={clear} className={secondaryButtonClass}>
                Clear
              </button>
            )}
          </div>
        </div>
        {filterError && (
          <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
            {filterError}
          </p>
        )}
      </form>

      <div className={`${cardClass} overflow-hidden`}>
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800">
          <div>
            <h2 className="font-bold text-lg dark:text-white">Company rides</h2>
            {data && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {data.totalElements} ride{data.totalElements === 1 ? "" : "s"} · company cost, including requests awaiting the driver:{" "}
                <strong className="text-gray-900 dark:text-white">{formatNaira(data.totalSpent)}</strong>
              </p>
            )}
          </div>
          {loading && <Spinner className="w-4 h-4 text-gray-400" />}
        </div>
        {error && <Alert tone="error" className="m-4">{error}</Alert>}
        {!error && data && data.content.length === 0 && (
          <EmptyState title="No rides found">
            {hasFilters ? "Try a different staff member or date range." : "Company-paid rides will appear here."}
          </EmptyState>
        )}
        {data && data.content.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Date</th>
                  <th scope="col" className={thClass}>Staff</th>
                  <th scope="col" className={thClass}>Route</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={`${thClass} text-right`}>Fare</th>
                  <th scope="col" className={`${thClass} text-right`}>Discount</th>
                  <th scope="col" className={`${thClass} text-right`}>Company pays</th>
                  <th scope="col" className={`${thClass} text-right`}>Staff pays</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.content.map((r) => (
                  <tr key={r.orderId}>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {formatDate(r.requestedDepartureTime || r.createdAt, true)}
                    </td>
                    <td className={tdClass}>
                      <span className="font-medium text-gray-900 dark:text-white">{r.passengerName || "—"}</span>
                      {r.passengerEmail && <span className="block text-xs text-gray-500 break-all">{r.passengerEmail}</span>}
                    </td>
                    <td className={`${tdClass} min-w-[14rem]`}>
                      <span className="block">{r.pickupAddress || "—"}</span>
                      <span className="block text-xs text-gray-500">→ {r.dropOffAddress || "—"}</span>
                      {r.seatsBooked > 1 && <span className="block text-xs text-gray-500">{r.seatsBooked} seats</span>}
                    </td>
                    <td className={tdClass}>
                      <Badge tone={statusTone(r.status)}>{r.status.replace(/_/g, " ").toLowerCase()}</Badge>
                    </td>
                    <td className={`${tdClass} text-right whitespace-nowrap`}>{formatNaira(r.grossFare)}</td>
                    <td className={`${tdClass} text-right whitespace-nowrap text-green-700 dark:text-green-400`}>
                      {r.companyDiscountAmount > 0 ? `−${formatNaira(r.companyDiscountAmount)}` : "—"}
                    </td>
                    <td className={`${tdClass} text-right whitespace-nowrap font-semibold text-gray-900 dark:text-white`}>
                      {formatNaira(r.companyShare)}
                      {r.companyCost !== r.companyShare && (
                        <span className="block text-xs font-normal text-gray-500">{formatNaira(r.companyCost)} after refund</span>
                      )}
                    </td>
                    <td className={`${tdClass} text-right whitespace-nowrap`}>{formatNaira(r.staffShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} disabled={loading} />}
      </div>
    </div>
  );
}
