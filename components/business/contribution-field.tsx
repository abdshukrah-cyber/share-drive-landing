"use client";

import type { CompanyContribution } from "@/lib/businessApi";

export type ContributionPreset = "FULL" | "75" | "50" | "25" | "PERCENT" | "FIXED";

export interface ContributionForm {
  preset: ContributionPreset;
  value: string;
}

export const contributionOptions: { preset: ContributionPreset; label: string }[] = [
  { preset: "FULL", label: "Full fare" },
  { preset: "75", label: "75%" },
  { preset: "50", label: "50%" },
  { preset: "25", label: "25%" },
  { preset: "PERCENT", label: "Other percentage" },
  { preset: "FIXED", label: "Fixed amount (₦)" },
];

export function toContributionForm(c: CompanyContribution | null | undefined): ContributionForm {
  if (c?.type === "FIXED") return { preset: "FIXED", value: String(c.value ?? "") };
  if (c?.type === "PERCENTAGE") {
    if (c.value === 75 || c.value === 50 || c.value === 25) return { preset: String(c.value) as ContributionPreset, value: "" };
    return { preset: "PERCENT", value: String(c.value ?? "") };
  }
  return { preset: "FULL", value: "" };
}

export function fromContributionForm(form: ContributionForm): { contribution?: CompanyContribution; error?: string } {
  if (form.preset === "FULL") return { contribution: { type: "FULL" } };
  if (form.preset === "PERCENT") {
    const n = Number(form.value);
    if (!form.value.trim() || !(n >= 1 && n <= 100)) return { error: "Enter a percentage from 1 to 100" };
    return { contribution: { type: "PERCENTAGE", value: n } };
  }
  if (form.preset === "FIXED") {
    const n = Number(form.value);
    if (!form.value.trim() || !(n >= 1)) return { error: "Enter an amount of ₦1 or more" };
    return { contribution: { type: "FIXED", value: n } };
  }
  return { contribution: { type: "PERCENTAGE", value: Number(form.preset) } };
}

/** What the company pays on a fare. Mirrors CompanyContribution.shareOf in Lapel. */
export function companyShareOf(c: CompanyContribution, fare: number): number {
  if (c.type === "PERCENTAGE") return Math.min(fare, Math.round(fare * (c.value ?? 0)) / 100);
  if (c.type === "FIXED") return Math.min(fare, c.value ?? 0);
  return fare;
}

/** Select plus the amount box when one is needed. `defaultLabel` adds a "company default" choice (null). */
export function ContributionSelect({
  id,
  form,
  onChange,
  inputClassName,
  defaultLabel,
}: {
  id: string;
  form: ContributionForm | null;
  onChange: (form: ContributionForm | null) => void;
  inputClassName: string;
  defaultLabel?: string;
}) {
  const needsValue = form?.preset === "PERCENT" || form?.preset === "FIXED";
  return (
    <div className="flex flex-col gap-2">
      <select
        id={id}
        value={form?.preset ?? ""}
        onChange={(e) => onChange(e.target.value ? { preset: e.target.value as ContributionPreset, value: "" } : null)}
        className={inputClassName}
      >
        {defaultLabel && <option value="">{defaultLabel}</option>}
        {contributionOptions.map((o) => (
          <option key={o.preset} value={o.preset}>
            {o.label}
          </option>
        ))}
      </select>
      {needsValue && (
        <input
          type="number"
          min={1}
          max={form.preset === "PERCENT" ? 100 : undefined}
          inputMode="decimal"
          aria-label={form.preset === "PERCENT" ? "Percentage the company pays" : "Naira the company pays per ride"}
          placeholder={form.preset === "PERCENT" ? "e.g. 60" : "e.g. 1000"}
          value={form.value}
          onChange={(e) => onChange({ ...form, value: e.target.value })}
          className={inputClassName}
        />
      )}
    </div>
  );
}
