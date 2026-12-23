"use client";

import { useState } from "react";
import { errorMessage, formatNaira, updatePolicy, type Company, type MyCompany } from "@/lib/businessApi";
import {
  companyShareOf,
  contributionOptions,
  fromContributionForm,
  toContributionForm,
  type ContributionForm,
} from "../contribution-field";
import { Alert, Field, Spinner, TextInput, cardClass, primaryButtonClass } from "../ui";

const EXAMPLE_FARES = [800, 2000, 5000];

export function PolicyTab({ my, onSaved }: { my: MyCompany; onSaved: (company: Company) => void }) {
  const { company } = my;
  const [form, setForm] = useState<ContributionForm>(() => toContributionForm(company.contribution));
  const [budget, setBudget] = useState(company.defaultMonthlyBudget == null ? "" : String(company.defaultMonthlyBudget));
  const [errors, setErrors] = useState<{ value?: string; budget?: string }>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const { contribution, error: contributionError } = fromContributionForm(form);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const errs: typeof errors = {};
    if (contributionError) errs.value = contributionError;
    if (budget.trim() && !(Number(budget) >= 0)) errs.budget = "Enter ₦0 or more, or leave it empty for no limit";
    setErrors(errs);
    if (errs.value || errs.budget || !contribution) return;
    setSaving(true);
    try {
      const updated = await updatePolicy(company.id, {
        contribution,
        defaultMonthlyBudget: budget.trim() ? Number(budget) : null,
      });
      onSaved(updated);
      setMessage({ tone: "success", text: "Saved. This applies to new bookings; rides already booked keep their split." });
    } catch (err) {
      setMessage({ tone: "error", text: errorMessage(err, "Couldn't save what you pay.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className={`${cardClass} p-6 md:p-8 max-w-3xl`}>
      <h2 className="font-bold text-lg mb-1 dark:text-white">What your company pays</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        This applies to everyone on your staff list. You can set a different amount for one person on the Staff tab.
      </p>
      <fieldset disabled={saving} className="space-y-6">
        <div role="radiogroup" aria-label="Company pays" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {contributionOptions.map((o) => {
            const selected = form.preset === o.preset;
            return (
              <label
                key={o.preset}
                className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-[#57370D] dark:focus-within:ring-[#E8B26A] ${
                  selected
                    ? "border-[#57370D] bg-[#57370D]/5 text-[#57370D] dark:border-[#E8B26A] dark:bg-[#E8B26A]/10 dark:text-[#E8B26A]"
                    : "border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400"
                }`}
              >
                <input
                  type="radio"
                  name="company-pays"
                  className="sr-only"
                  checked={selected}
                  onChange={() => {
                    setForm({ preset: o.preset, value: "" });
                    setErrors((p) => ({ ...p, value: undefined }));
                  }}
                />
                {o.label}
              </label>
            );
          })}
        </div>

        {(form.preset === "PERCENT" || form.preset === "FIXED") && (
          <Field
            id="policy-value"
            label={form.preset === "PERCENT" ? "Percentage of the fare" : "Amount per ride (₦)"}
            required
            error={errors.value}
            hint={form.preset === "FIXED" ? "If a ride costs less than this, you only pay the fare." : undefined}
          >
            <TextInput
              id="policy-value"
              type="number"
              inputMode="decimal"
              min={1}
              max={form.preset === "PERCENT" ? 100 : undefined}
              hasHint={form.preset === "FIXED"}
              placeholder={form.preset === "PERCENT" ? "60" : "1000"}
              value={form.value}
              error={errors.value}
              onChange={(e) => {
                setForm({ ...form, value: e.target.value });
                setErrors((p) => ({ ...p, value: undefined }));
              }}
            />
          </Field>
        )}

        {contribution && (
          <table className="w-full text-sm">
            <caption className="text-left text-xs text-gray-500 dark:text-gray-400 mb-2">Examples</caption>
            <thead>
              <tr className="text-left text-xs text-gray-500 dark:text-gray-400">
                <th scope="col" className="py-1 font-medium">Fare</th>
                <th scope="col" className="py-1 font-medium">Company pays</th>
                <th scope="col" className="py-1 font-medium">Staff pays</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLE_FARES.map((fare) => {
                const share = companyShareOf(contribution, fare);
                return (
                  <tr key={fare} className="border-t border-gray-100 dark:border-gray-800 dark:text-gray-200">
                    <td className="py-2">{formatNaira(fare)}</td>
                    <td className="py-2 font-semibold">{formatNaira(share)}</td>
                    <td className="py-2">{formatNaira(fare - share)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <Field
          id="policy-budget"
          label="Monthly limit per staff member (₦)"
          error={errors.budget}
          hint="The most your company pays for one person in a month. Leave empty for no limit."
        >
          <TextInput
            id="policy-budget"
            type="number"
            inputMode="decimal"
            min={0}
            step="100"
            hasHint
            placeholder="No limit"
            value={budget}
            error={errors.budget}
            onChange={(e) => {
              setBudget(e.target.value);
              setErrors((p) => ({ ...p, budget: undefined }));
            }}
          />
        </Field>

        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <button type="submit" className={primaryButtonClass}>
          {saving && <Spinner />}
          {saving ? "Saving…" : "Save"}
        </button>
      </fieldset>
    </form>
  );
}
