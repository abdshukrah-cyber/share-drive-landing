"use client";

import { useCallback, useEffect, useState } from "react";
import {
  describeContribution,
  errorMessage,
  formatNaira,
  getMembers,
  removeMember,
  updateMember,
  type CompanyMember,
  type CompanyMemberRole,
  type MyCompany,
} from "@/lib/businessApi";
import { ContributionSelect, fromContributionForm, toContributionForm, type ContributionForm } from "../contribution-field";
import {
  Alert,
  Badge,
  EmptyState,
  Spinner,
  cardClass,
  compactInputClass,
  smallButtonClass,
  tableClass,
  tdClass,
  thClass,
} from "../ui";

interface EditState {
  memberId: string;
  role: CompanyMemberRole;
  department: string;
  budgetMode: "default" | "custom";
  budget: string;
  // null = company default
  pays: ContributionForm | null;
}

const roleTone = { OWNER: "brown", ADMIN: "blue", STAFF: "gray" } as const;

function memberName(m: CompanyMember) {
  const name = [m.firstName, m.lastName].filter(Boolean).join(" ");
  return name || m.email || m.phoneNumber || "Unnamed";
}

export function StaffTab({ my, onChanged }: { my: MyCompany; onChanged: () => void }) {
  const companyId = my.company.id;
  const actorRole = my.membership.role;
  const isOwner = actorRole === "OWNER";

  const [members, setMembers] = useState<CompanyMember[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<EditState | null>(null);
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setMembers(await getMembers(companyId));
    } catch (err) {
      setError(errorMessage(err, "Couldn't load staff."));
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const canEdit = (m: CompanyMember) => m.role !== "OWNER" || isOwner;
  const canRemove = (m: CompanyMember) => m.role !== "OWNER" && (m.role !== "ADMIN" || isOwner) && m.userId !== my.membership.userId;

  const startEdit = (m: CompanyMember) => {
    setEditError("");
    setNotice("");
    setEdit({
      memberId: m.id,
      role: m.role,
      department: m.department ?? "",
      budgetMode: m.monthlyBudget == null ? "default" : "custom",
      budget: m.monthlyBudget == null ? "" : String(m.monthlyBudget),
      pays: m.contribution ? toContributionForm(m.contribution) : null,
    });
  };

  const saveEdit = async (m: CompanyMember) => {
    if (!edit) return;
    setEditError("");
    const body: Parameters<typeof updateMember>[2] = { department: edit.department.trim() };
    if (edit.budgetMode === "default") {
      body.useCompanyDefaultBudget = true;
    } else {
      const value = Number(edit.budget);
      if (!edit.budget.trim() || Number.isNaN(value) || value < 0) {
        setEditError("Enter a monthly budget of ₦0 or more");
        return;
      }
      body.monthlyBudget = value;
    }
    if (edit.pays) {
      const { contribution, error: paysError } = fromContributionForm(edit.pays);
      if (paysError) {
        setEditError(paysError);
        return;
      }
      body.contribution = contribution;
    } else {
      body.useCompanyDefaultContribution = true;
    }
    if (isOwner && m.role !== "OWNER" && edit.role !== m.role) body.role = edit.role;

    setSaving(true);
    try {
      const updated = await updateMember(companyId, m.id, body);
      setMembers((prev) => prev?.map((x) => (x.id === m.id ? { ...x, ...updated } : x)) ?? null);
      setEdit(null);
      setNotice(`${memberName(updated ?? m)} updated.`);
    } catch (err) {
      setEditError(errorMessage(err, "Couldn't save changes."));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (m: CompanyMember) => {
    if (!window.confirm(`Remove ${memberName(m)} from ${my.company.name}? They won't be able to charge rides to the company.`)) {
      return;
    }
    setRemovingId(m.id);
    setError("");
    setNotice("");
    try {
      await removeMember(companyId, m.id);
      setMembers((prev) => prev?.filter((x) => x.id !== m.id) ?? null);
      setNotice(`${memberName(m)} was removed.`);
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Couldn't remove this member."));
    } finally {
      setRemovingId(null);
    }
  };

  const q = search.trim().toLowerCase();
  const visible = (members ?? []).filter(
    (m) =>
      !q ||
      [memberName(m), m.email, m.phoneNumber, m.department].some((v) => (v || "").toLowerCase().includes(q))
  );

  return (
    <div className="space-y-4">
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className={`${cardClass} overflow-hidden`}>
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-bold text-lg dark:text-white">
            Staff {members && <span className="text-gray-400 font-normal">({members.length})</span>}
          </h2>
          <div className="flex items-center gap-3">
            {loading && <Spinner className="w-4 h-4 text-gray-400" />}
            <label htmlFor="staff-search" className="sr-only">
              Search staff
            </label>
            <input
              id="staff-search"
              type="search"
              placeholder="Search name, email, department"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${compactInputClass} sm:w-64`}
            />
          </div>
        </div>

        {members && visible.length === 0 && (
          <EmptyState title={q ? "No staff match your search" : "No staff yet"}>
            {!q && "Upload your staff list on the Add staff tab. People appear here once they sign up with their work email."}
          </EmptyState>
        )}

        {visible.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Name</th>
                  <th scope="col" className={thClass}>Role</th>
                  <th scope="col" className={thClass}>Department</th>
                  <th scope="col" className={thClass}>Company pays</th>
                  <th scope="col" className={`${thClass} text-right`}>Monthly budget</th>
                  <th scope="col" className={`${thClass} text-right`}>Spent this month</th>
                  <th scope="col" className={`${thClass} text-right`}>Remaining</th>
                  <th scope="col" className={`${thClass} text-right`}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {visible.map((m) => {
                  const editing = edit?.memberId === m.id;
                  return (
                    <tr key={m.id} className={editing ? "bg-[#57370D]/5 dark:bg-[#E8B26A]/5" : undefined}>
                      <td className={tdClass}>
                        <span className="font-medium text-gray-900 dark:text-white">{memberName(m)}</span>
                        <span className="block text-xs text-gray-500 break-all">{m.email || m.phoneNumber}</span>
                      </td>
                      <td className={tdClass}>
                        {editing && isOwner && m.role !== "OWNER" ? (
                          <>
                            <label htmlFor={`role-${m.id}`} className="sr-only">Role</label>
                            <select
                              id={`role-${m.id}`}
                              value={edit.role}
                              onChange={(e) => setEdit({ ...edit, role: e.target.value as CompanyMemberRole })}
                              className={compactInputClass}
                            >
                              <option value="STAFF">Staff</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          </>
                        ) : (
                          <Badge tone={roleTone[m.role]}>{m.role.toLowerCase()}</Badge>
                        )}
                      </td>
                      <td className={tdClass}>
                        {editing ? (
                          <>
                            <label htmlFor={`dept-${m.id}`} className="sr-only">Department</label>
                            <input
                              id={`dept-${m.id}`}
                              value={edit.department}
                              onChange={(e) => setEdit({ ...edit, department: e.target.value })}
                              placeholder="e.g. Sales"
                              className={`${compactInputClass} min-w-[8rem]`}
                            />
                          </>
                        ) : (
                          m.department || <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className={tdClass}>
                        {editing ? (
                          <div className="min-w-[11rem]">
                            <label htmlFor={`pays-${m.id}`} className="sr-only">Company pays</label>
                            <ContributionSelect
                              id={`pays-${m.id}`}
                              form={edit.pays}
                              onChange={(pays) => setEdit({ ...edit, pays })}
                              inputClassName={compactInputClass}
                              defaultLabel={`Company default (${describeContribution(my.company.contribution)})`}
                            />
                          </div>
                        ) : (
                          <>
                            {describeContribution(m.effectiveContribution)}
                            <span className="block text-xs text-gray-500">{m.contribution ? "custom" : "company default"}</span>
                          </>
                        )}
                      </td>
                      <td className={`${tdClass} text-right whitespace-nowrap`}>
                        {editing ? (
                          <div className="flex flex-col items-end gap-2 min-w-[11rem]">
                            <label htmlFor={`budget-mode-${m.id}`} className="sr-only">Budget type</label>
                            <select
                              id={`budget-mode-${m.id}`}
                              value={edit.budgetMode}
                              onChange={(e) => setEdit({ ...edit, budgetMode: e.target.value as EditState["budgetMode"] })}
                              className={compactInputClass}
                            >
                              <option value="default">
                                Company default ({my.company.defaultMonthlyBudget != null ? formatNaira(my.company.defaultMonthlyBudget) : "unlimited"})
                              </option>
                              <option value="custom">Custom amount</option>
                            </select>
                            {edit.budgetMode === "custom" && (
                              <>
                                <label htmlFor={`budget-${m.id}`} className="sr-only">Monthly budget (₦)</label>
                                <input
                                  id={`budget-${m.id}`}
                                  type="number"
                                  min={0}
                                  step="100"
                                  inputMode="decimal"
                                  value={edit.budget}
                                  onChange={(e) => setEdit({ ...edit, budget: e.target.value })}
                                  placeholder="₦"
                                  className={`${compactInputClass} text-right`}
                                />
                              </>
                            )}
                          </div>
                        ) : (
                          <>
                            {m.effectiveMonthlyBudget != null ? formatNaira(m.effectiveMonthlyBudget) : "Unlimited"}
                            <span className="block text-xs text-gray-500">
                              {m.monthlyBudget != null ? "custom" : "company default"}
                            </span>
                          </>
                        )}
                      </td>
                      <td className={`${tdClass} text-right whitespace-nowrap`}>{formatNaira(m.spentThisMonth)}</td>
                      <td className={`${tdClass} text-right whitespace-nowrap`}>
                        {m.remainingThisMonth != null ? formatNaira(m.remainingThisMonth) : "—"}
                      </td>
                      <td className={`${tdClass} text-right whitespace-nowrap`}>
                        {editing ? (
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => saveEdit(m)}
                                disabled={saving}
                                className={`${smallButtonClass} bg-[#57370D] hover:bg-[#3d2609] text-white dark:bg-[#E8B26A] dark:text-[#1a1206]`}
                              >
                                {saving && <Spinner className="w-3 h-3" />}
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEdit(null)}
                                disabled={saving}
                                className={`${smallButtonClass} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200`}
                              >
                                Cancel
                              </button>
                            </div>
                            {editError && (
                              <p role="alert" className="text-xs text-red-600 dark:text-red-400 whitespace-normal max-w-[14rem]">
                                {editError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            {canEdit(m) && (
                              <button
                                type="button"
                                onClick={() => startEdit(m)}
                                disabled={!!edit}
                                className={`${smallButtonClass} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700`}
                                aria-label={`Edit ${memberName(m)}`}
                              >
                                Edit
                              </button>
                            )}
                            {canRemove(m) && (
                              <button
                                type="button"
                                onClick={() => handleRemove(m)}
                                disabled={removingId === m.id || !!edit}
                                className={`${smallButtonClass} text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`}
                                aria-label={`Remove ${memberName(m)}`}
                              >
                                {removingId === m.id && <Spinner className="w-3 h-3" />}
                                Remove
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
