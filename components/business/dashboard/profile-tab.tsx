"use client";

import { useState } from "react";
import { errorMessage, updateCompany, type Company, type MyCompany } from "@/lib/businessApi";
import {
  CompanyFields,
  companyToForm,
  formToCompanyRequest,
  validateCompanyForm,
  type CompanyFormErrors,
  type CompanyFormValues,
} from "../company-fields";
import { Alert, Spinner, cardClass, primaryButtonClass } from "../ui";

export function ProfileTab({ my, onSaved }: { my: MyCompany; onSaved: (company: Company) => void }) {
  const [values, setValues] = useState<CompanyFormValues>(() => companyToForm(my.company));
  const [errors, setErrors] = useState<CompanyFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const errs = validateCompanyForm(values);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setSaving(true);
    try {
      const updated = await updateCompany(my.company.id, formToCompanyRequest(values));
      onSaved(updated);
      setValues(companyToForm(updated));
      setMessage({ tone: "success", text: "Company profile saved." });
    } catch (err) {
      setMessage({ tone: "error", text: errorMessage(err, "Couldn't save the company profile.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className={`${cardClass} p-6 md:p-8 max-w-3xl`}>
      <h2 className="font-bold text-lg mb-1 dark:text-white">Company profile</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Your business rate and approval status are managed by ShareDrive. Contact us to change them.
      </p>
      <fieldset disabled={saving} className="space-y-6">
        <CompanyFields
          idPrefix="profile"
          values={values}
          errors={errors}
          onChange={(field, value) => {
            setValues((prev) => ({ ...prev, [field]: value }));
            setErrors((prev) => ({ ...prev, [field]: undefined }));
          }}
        />
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <button type="submit" className={primaryButtonClass}>
          {saving && <Spinner />}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </fieldset>
    </form>
  );
}
