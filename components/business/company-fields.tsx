"use client";

import type { Company, CompanyProfileRequest } from "@/lib/businessApi";
import { isValidEmail } from "@/lib/staffList";
import { Field, SelectInput, TextInput } from "./ui";

// Company profile fields shared by registration, "register your company" (signed in) and profile edit.

export interface CompanyFormValues {
  name: string;
  registrationNumber: string;
  industry: string;
  companySize: string;
  address: string;
  city: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
}

export const emptyCompanyForm: CompanyFormValues = {
  name: "",
  registrationNumber: "",
  industry: "",
  companySize: "",
  address: "",
  city: "",
  website: "",
  contactEmail: "",
  contactPhone: "",
};

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

export function companyToForm(company: Company): CompanyFormValues {
  return {
    name: company.name ?? "",
    registrationNumber: company.registrationNumber ?? "",
    industry: company.industry ?? "",
    companySize: company.companySize ?? "",
    address: company.address ?? "",
    city: company.city ?? "",
    website: company.website ?? "",
    contactEmail: company.contactEmail ?? "",
    contactPhone: company.contactPhone ?? "",
  };
}

const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function formToCompanyRequest(values: CompanyFormValues): CompanyProfileRequest {
  return {
    name: values.name.trim(),
    registrationNumber: orNull(values.registrationNumber),
    industry: orNull(values.industry),
    companySize: orNull(values.companySize),
    address: orNull(values.address),
    city: orNull(values.city),
    website: orNull(values.website),
    contactEmail: orNull(values.contactEmail),
    contactPhone: orNull(values.contactPhone),
  };
}

export type CompanyFormErrors = Partial<Record<keyof CompanyFormValues, string>>;

export function validateCompanyForm(values: CompanyFormValues): CompanyFormErrors {
  const errors: CompanyFormErrors = {};
  if (!values.name.trim()) errors.name = "Company name is required";
  else if (values.name.trim().length > 120) errors.name = "Company name is too long";
  if (values.contactEmail.trim() && !isValidEmail(values.contactEmail))
    errors.contactEmail = "Enter a valid email address";
  return errors;
}

export function CompanyFields({
  values,
  errors,
  onChange,
  disabled,
  idPrefix = "company",
}: {
  values: CompanyFormValues;
  errors: CompanyFormErrors;
  onChange: (field: keyof CompanyFormValues, value: string) => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const id = (f: string) => `${idPrefix}-${f}`;
  const bind = (field: keyof CompanyFormValues) => ({
    id: id(field),
    value: values[field],
    error: errors[field],
    disabled,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange(field, e.target.value),
  });

  return (
    <div className="grid sm:grid-cols-2 gap-5">
      <Field id={id("name")} label="Company name" required error={errors.name} className="sm:col-span-2">
        <TextInput {...bind("name")} required autoComplete="organization" placeholder="Acme Logistics Ltd" />
      </Field>
      <Field id={id("registrationNumber")} label="Registration (RC) number" error={errors.registrationNumber}>
        <TextInput {...bind("registrationNumber")} placeholder="RC123456" />
      </Field>
      <Field id={id("industry")} label="Industry" error={errors.industry}>
        <TextInput {...bind("industry")} placeholder="Logistics, fintech, healthcare…" />
      </Field>
      <Field id={id("companySize")} label="Company size" error={errors.companySize}>
        <SelectInput {...bind("companySize")}>
          <option value="">Select size</option>
          {COMPANY_SIZES.map((s) => (
            <option key={s} value={s}>
              {s} staff
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field id={id("website")} label="Website" error={errors.website}>
        <TextInput {...bind("website")} type="url" inputMode="url" autoComplete="url" placeholder="https://acme.ng" />
      </Field>
      <Field id={id("address")} label="Address" error={errors.address}>
        <TextInput {...bind("address")} autoComplete="street-address" placeholder="12 Admiralty Way" />
      </Field>
      <Field id={id("city")} label="City" error={errors.city}>
        <TextInput {...bind("city")} autoComplete="address-level2" placeholder="Lagos" />
      </Field>
      <Field
        id={id("contactEmail")}
        label="Billing / contact email"
        error={errors.contactEmail}
        hint="Payment receipts go here. Defaults to the owner's email."
      >
        <TextInput {...bind("contactEmail")} hasHint type="email" autoComplete="email" placeholder="billing@acme.ng" />
      </Field>
      <Field id={id("contactPhone")} label="Contact phone" error={errors.contactPhone}>
        <TextInput {...bind("contactPhone")} type="tel" autoComplete="tel" placeholder="+234 800 000 0000" />
      </Field>
    </div>
  );
}
