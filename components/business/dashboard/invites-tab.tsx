"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  errorMessage,
  formatDate,
  formatNaira,
  getInvites,
  inviteStaff,
  resendInvite,
  revokeInvite,
  describeContribution,
  type CompanyInvite,
  type InviteResult,
  type Invitee,
  type MyCompany,
} from "@/lib/businessApi";
import { isValidEmail, readStaffFile, type StaffRow } from "@/lib/staffList";
import { ContributionSelect, fromContributionForm, type ContributionForm } from "../contribution-field";
import {
  Alert,
  Badge,
  CopyButton,
  EmptyState,
  Field,
  SelectInput,
  Spinner,
  TextInput,
  cardClass,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  smallButtonClass,
  tableClass,
  tdClass,
  thClass,
} from "../ui";

const CHUNK_SIZE = 200;

const statusTone = { PENDING: "amber", ACCEPTED: "green", REVOKED: "gray", EXPIRED: "red" } as const;
const statusText = { PENDING: "not joined yet", ACCEPTED: "joined", REVOKED: "removed", EXPIRED: "expired" } as const;

function SingleInviteForm({ my, onDone }: { my: MyCompany; onDone: (r: InviteResult) => void }) {
  const isOwner = my.membership.role === "OWNER";
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"STAFF" | "ADMIN">("STAFF");
  const [budget, setBudget] = useState("");
  const [department, setDepartment] = useState("");
  const [pays, setPays] = useState<ContributionForm | null>(null);
  const [errors, setErrors] = useState<{ contact?: string; budget?: string; pays?: string }>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const value = contact.trim();
    const errs: typeof errors = {};
    const looksLikeEmail = value.includes("@");
    if (!value) errs.contact = "Enter an email address or phone number";
    else if (looksLikeEmail && !isValidEmail(value)) errs.contact = "Enter a valid email address";
    else if (!looksLikeEmail && !/^\+?[\d\s()-]{7,}$/.test(value)) errs.contact = "Enter a valid phone number";
    if (budget.trim() && (Number.isNaN(Number(budget)) || Number(budget) < 0)) errs.budget = "Enter ₦0 or more";
    const own = pays ? fromContributionForm(pays) : {};
    if (own.error) errs.pays = own.error;
    setErrors(errs);
    if (errs.contact || errs.budget || errs.pays) return;

    const invitee: Invitee = {
      ...(looksLikeEmail ? { email: value } : { phoneNumber: value.replace(/[\s()-]/g, "") }),
      ...(name.trim() ? { name: name.trim() } : {}),
      role,
      ...(budget.trim() ? { monthlyBudget: Number(budget) } : {}),
      ...(own.contribution ? { contribution: own.contribution } : {}),
      ...(department.trim() ? { department: department.trim() } : {}),
    };
    setSending(true);
    try {
      const result = await inviteStaff(my.company.id, [invitee]);
      onDone(result);
      if (result.created.length || result.updated.length) {
        setPays(null);
        setContact("");
        setName("");
        setBudget("");
        setDepartment("");
        setRole("STAFF");
      }
    } catch (err) {
      setFormError(errorMessage(err, "Couldn't add this person."));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className={`${cardClass} p-6`}>
      <h2 className="font-bold text-lg mb-1 dark:text-white">Add one person</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
        Use their work email. If you only have a phone number, we&apos;ll text them a join code.
      </p>
      <fieldset disabled={sending} className="space-y-4">
        <Field id="invite-contact" label="Work email or phone" required error={errors.contact}>
          <TextInput
            id="invite-contact"
            value={contact}
            error={errors.contact}
            autoComplete="off"
            placeholder="ada@acme.ng or +2348011111111"
            onChange={(e) => {
              setContact(e.target.value);
              setErrors((p) => ({ ...p, contact: undefined }));
            }}
          />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="invite-name" label="Name">
            <TextInput id="invite-name" value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field id="invite-role" label="Role">
            <SelectInput id="invite-role" value={role} onChange={(e) => setRole(e.target.value as "STAFF" | "ADMIN")}>
              <option value="STAFF">Staff</option>
              {isOwner && <option value="ADMIN">Admin (can manage the company)</option>}
            </SelectInput>
          </Field>
          <Field
            id="invite-budget"
            label="Monthly budget (₦)"
            error={errors.budget}
            hint="Empty uses the company default."
          >
            <TextInput
              id="invite-budget"
              type="number"
              min={0}
              step="100"
              inputMode="decimal"
              hasHint
              value={budget}
              error={errors.budget}
              onChange={(e) => {
                setBudget(e.target.value);
                setErrors((p) => ({ ...p, budget: undefined }));
              }}
            />
          </Field>
          <Field id="invite-department" label="Department">
            <TextInput id="invite-department" value={department} onChange={(e) => setDepartment(e.target.value)} />
          </Field>
          <Field id="invite-pays" label="Company pays" error={errors.pays} className="sm:col-span-2">
            <ContributionSelect
              id="invite-pays"
              form={pays}
              onChange={(f) => {
                setPays(f);
                setErrors((p) => ({ ...p, pays: undefined }));
              }}
              inputClassName={inputClass}
              defaultLabel={`Company default (${describeContribution(my.company.contribution)})`}
            />
          </Field>
        </div>
        {formError && <Alert tone="error">{formError}</Alert>}
        <button type="submit" className={primaryButtonClass}>
          {sending && <Spinner />}
          {sending ? "Adding…" : "Add to staff list"}
        </button>
      </fieldset>
    </form>
  );
}

function BulkInvite({ my, onDone }: { my: MyCompany; onDone: (r: InviteResult) => void }) {
  const isOwner = my.membership.role === "OWNER";
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<StaffRow[] | null>(null);
  const [parseError, setParseError] = useState("");
  const [sendError, setSendError] = useState("");
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ sent: number; total: number } | null>(null);

  const validRows = rows?.filter((r) => !r.error) ?? [];
  const invalidRows = rows?.filter((r) => r.error) ?? [];

  const reset = () => {
    setRows(null);
    setFileName("");
    setParseError("");
    setSendError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleFile = async (file: File | undefined) => {
    setParseError("");
    setSendError("");
    setRows(null);
    if (!file) return;
    setReading(true);
    setFileName(file.name);
    try {
      const parsed = await readStaffFile(file, isOwner);
      if (parsed.error) setParseError(parsed.error);
      else setRows(parsed.rows);
    } catch {
      setParseError("We couldn't read that file. Try again, or save it as .csv.");
    } finally {
      setReading(false);
      // Let the same file be picked again after it is fixed.
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const send = async () => {
    if (!validRows.length) return;
    setSendError("");
    const combined: InviteResult = { created: [], updated: [], skipped: [] };
    setProgress({ sent: 0, total: validRows.length });
    try {
      for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
        const chunk = validRows.slice(i, i + CHUNK_SIZE).map((r) => r.invitee);
        const result = await inviteStaff(my.company.id, chunk);
        combined.created.push(...(result.created ?? []));
        combined.updated.push(...(result.updated ?? []));
        combined.skipped.push(...(result.skipped ?? []));
        setProgress({ sent: Math.min(i + CHUNK_SIZE, validRows.length), total: validRows.length });
      }
      onDone(combined);
      reset();
    } catch (err) {
      // Earlier chunks may already have gone through; report them too.
      if (combined.created.length || combined.updated.length || combined.skipped.length) onDone(combined);
      setSendError(
        `${errorMessage(err, "Upload failed.")}${combined.created.length ? ` ${combined.created.length} people were added before the error; it's safe to upload the file again.` : ""}`
      );
    } finally {
      setProgress(null);
    }
  };

  const downloadTemplate = () => {
    const csv =
      "email,name,department,monthly budget,company pays\n" +
      "ada@yourcompany.ng,Ada Obi,Sales,50000,full\n" +
      "tunde@yourcompany.ng,Tunde Bello,Operations,,50%\n" +
      "zainab@yourcompany.ng,Zainab Musa,Finance,,₦1000\n";
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sharedrive-staff-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`${cardClass} p-6`}>
      <h2 className="font-bold text-lg mb-1 dark:text-white">Upload your staff list</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
        CSV or Excel (.xlsx). Only the <strong>email</strong> column is needed. You can also add name, department, monthly
        budget and company pays (full, 50% or an amount like ₦1000).
      </p>
      <p className="text-sm mb-5">
        <button type="button" onClick={downloadTemplate} className="text-[#57370D] dark:text-[#E8B26A] font-semibold hover:underline">
          Download template
        </button>
      </p>

      <label
        htmlFor="invite-csv"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!progress && !reading) handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl px-4 py-8 text-center cursor-pointer focus-within:ring-2 focus-within:ring-[#57370D] dark:focus-within:ring-[#E8B26A] hover:border-[#57370D] dark:hover:border-[#E8B26A] transition-colors ${
          dragging ? "border-[#57370D] dark:border-[#E8B26A] bg-[#57370D]/5" : "border-gray-300 dark:border-gray-700"
        }`}
      >
        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
          {reading ? "Reading your file…" : fileName || "Choose a file or drop it here"}
        </span>
        <span className="text-xs text-gray-500">.csv or .xlsx, up to 5 MB</span>
        <input
          ref={fileRef}
          id="invite-csv"
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          disabled={!!progress || reading}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>

      {parseError && <Alert tone="error" className="mt-4">{parseError}</Alert>}

      {rows && (
        <div className="mt-5 space-y-4">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <strong>{validRows.length}</strong> ready to add
            {invalidRows.length > 0 && (
              <>
                , <strong className="text-red-600 dark:text-red-400">{invalidRows.length}</strong> with problems (won&apos;t be added)
              </>
            )}
            .
          </p>
          <div className="relative max-h-72 overflow-auto border border-gray-200 dark:border-gray-800 rounded-xl">
            <table className={tableClass}>
              <thead className="sticky top-0">
                <tr>
                  <th scope="col" className={thClass}>Row</th>
                  <th scope="col" className={thClass}>Email / phone</th>
                  <th scope="col" className={thClass}>Name</th>
                  <th scope="col" className={thClass}>Role</th>
                  <th scope="col" className={thClass}>Monthly budget</th>
                  <th scope="col" className={thClass}>Company pays</th>
                  <th scope="col" className={thClass}>Department</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {rows.slice(0, 500).map((r) => (
                  <tr key={r.line} className={r.error ? "bg-red-50 dark:bg-red-900/10" : undefined}>
                    <td className={tdClass}>{r.line}</td>
                    <td className={`${tdClass} break-all`}>
                      {r.invitee.email || r.invitee.phoneNumber || "—"}
                      {r.error && <span className="block text-xs text-red-600 dark:text-red-400">{r.error}</span>}
                    </td>
                    <td className={tdClass}>{r.invitee.name || "—"}</td>
                    <td className={tdClass}>{(r.invitee.role || "STAFF").toLowerCase()}</td>
                    <td className={tdClass}>{r.invitee.monthlyBudget != null ? formatNaira(r.invitee.monthlyBudget) : "default"}</td>
                      <td className={tdClass}>{r.invitee.contribution ? describeContribution(r.invitee.contribution) : "default"}</td>
                    <td className={tdClass}>{r.invitee.department || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 500 && (
              <p className="px-4 py-2 text-xs text-gray-500">Showing the first 500 of {rows.length} rows.</p>
            )}
          </div>
          {sendError && <Alert tone="error">{sendError}</Alert>}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={send} disabled={!validRows.length || !!progress} className={primaryButtonClass}>
              {progress && <Spinner />}
              {progress ? `Adding ${progress.sent}/${progress.total}…` : `Add ${validRows.length} staff`}
            </button>
            <button type="button" onClick={reset} disabled={!!progress} className={secondaryButtonClass}>
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultPanel({ result, approved, onClose }: { result: InviteResult; approved: boolean; onClose: () => void }) {
  return (
    <div className="space-y-3">
      {result.created.length > 0 && (
        <Alert tone="success" title={`${result.created.length} added to your staff list`}>
          {approved
            ? "We've told them how to sign up. They can pay with the company as soon as their work email is verified in the app."
            : "We'll message them as soon as your company is approved."}
        </Alert>
      )}
      {result.updated.length > 0 && (
        <Alert tone="info" title={`${result.updated.length} already on your list, updated`}>
          Their settings were changed. We didn&apos;t message them again.
        </Alert>
      )}
      {result.skipped.length > 0 && (
        <Alert tone="warning" title={`${result.skipped.length} skipped`}>
          <ul className="relative list-disc pl-5 max-h-48 overflow-auto">
            {result.skipped.map((s, i) => (
              <li key={i}>
                {s.email || s.phoneNumber || "(no contact)"}: {s.reason}
              </li>
            ))}
          </ul>
        </Alert>
      )}
      <button type="button" onClick={onClose} className="text-sm text-gray-500 hover:underline">
        Dismiss
      </button>
    </div>
  );
}

export function InvitesTab({ my }: { my: MyCompany }) {
  const companyId = my.company.id;
  const invitesPaused = my.company.status === "SUSPENDED" || my.company.status === "REJECTED";
  const [invites, setInvites] = useState<CompanyInvite[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<InviteResult | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [filter, setFilter] = useState<"ALL" | CompanyInvite["status"]>("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setInvites(await getInvites(companyId));
    } catch (err) {
      setError(errorMessage(err, "Couldn't load invites."));
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleResult = (r: InviteResult) => {
    setResult(r);
    if (r.created.length || r.updated.length) load();
  };

  const act = async (invite: CompanyInvite, action: "resend" | "revoke") => {
    if (action === "revoke" && !window.confirm(`Remove ${invite.email || invite.phoneNumber || invite.code} from your staff list?`)) return;
    setBusyId(invite.id);
    setActionMsg(null);
    try {
      const updated = action === "resend" ? await resendInvite(companyId, invite.id) : await revokeInvite(companyId, invite.id);
      setInvites((prev) => prev?.map((x) => (x.id === invite.id ? { ...x, ...(updated ?? {}), ...(action === "revoke" && !updated ? { status: "REVOKED" as const } : {}) } : x)) ?? null);
      setActionMsg({ tone: "success", text: action === "resend" ? "Message sent again." : "Removed from your staff list." });
    } catch (err) {
      setActionMsg({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const linkFor = (i: CompanyInvite) =>
    i.invitationLink || `${typeof window !== "undefined" ? window.location.origin : ""}/business/join?code=${encodeURIComponent(i.code)}`;

  const visible = (invites ?? []).filter((i) => filter === "ALL" || i.status === filter);

  return (
    <div className="space-y-6">
      {invitesPaused ? (
        <Alert tone="warning">Adding staff is paused while your company is {my.company.status === "SUSPENDED" ? "suspended" : "not approved"}.</Alert>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          <BulkInvite my={my} onDone={handleResult} />
          <SingleInviteForm my={my} onDone={handleResult} />
        </div>
      )}

      {result && <ResultPanel result={result} approved={my.company.status === "ACTIVE"} onClose={() => setResult(null)} />}

      <div className={`${cardClass} overflow-hidden`}>
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-bold text-lg dark:text-white">Staff list</h2>
          <div className="flex items-center gap-3">
            {loading && <Spinner className="w-4 h-4 text-gray-400" />}
            <label htmlFor="invite-filter" className="sr-only">Filter by status</label>
            <select
              id="invite-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm dark:text-white"
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Not joined yet</option>
              <option value="ACCEPTED">Joined</option>
              <option value="EXPIRED">Expired</option>
              <option value="REVOKED">Removed</option>
            </select>
          </div>
        </div>
        {actionMsg && <Alert tone={actionMsg.tone} className="m-4">{actionMsg.text}</Alert>}
        {error && <Alert tone="error" className="m-4">{error}</Alert>}
        {invites && visible.length === 0 && <EmptyState title={filter === "ALL" ? "Your staff list is empty" : "Nobody here"}>{filter === "ALL" && "Upload a file or add someone above."}</EmptyState>}
        {visible.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th scope="col" className={thClass}>Person</th>
                  <th scope="col" className={thClass}>Role</th>
                  <th scope="col" className={thClass}>Company pays</th>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={thClass}>Added</th>
                  <th scope="col" className={`${thClass} text-right`}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {visible.map((i) => (
                  <tr key={i.id}>
                    <td className={tdClass}>
                      <span className="font-medium text-gray-900 dark:text-white">{i.name || i.email || i.phoneNumber}</span>
                      {i.name && <span className="block text-xs text-gray-500 break-all">{i.email || i.phoneNumber}</span>}
                      {(i.department || i.monthlyBudget != null) && (
                        <span className="block text-xs text-gray-500">
                          {[i.department, i.monthlyBudget != null ? `${formatNaira(i.monthlyBudget)}/month` : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>{i.role.toLowerCase()}</td>
                    <td className={tdClass}>{i.contribution ? describeContribution(i.contribution) : "company default"}</td>
                    <td className={tdClass}>
                      <Badge tone={statusTone[i.status]}>{statusText[i.status]}</Badge>
                      {i.status === "ACCEPTED" && i.acceptedAt && (
                        <span className="block text-xs text-gray-500 mt-1">{formatDate(i.acceptedAt)}</span>
                      )}
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      {formatDate(i.createdAt)}
                      {i.status === "PENDING" && i.expiresAt && (
                        <span className="block text-xs text-gray-500">code expires {formatDate(i.expiresAt)}</span>
                      )}
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <div className="flex justify-end flex-wrap gap-2">
                        {i.status === "PENDING" && <CopyButton text={linkFor(i)} label="Copy link" />}
                        {(i.status === "PENDING" || i.status === "EXPIRED") && my.company.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => act(i, "resend")}
                            disabled={busyId === i.id}
                            className={`${smallButtonClass} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700`}
                          >
                            {busyId === i.id && <Spinner className="w-3 h-3" />}
                            Send again
                          </button>
                        )}
                        {i.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => act(i, "revoke")}
                            disabled={busyId === i.id}
                            className={`${smallButtonClass} text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
