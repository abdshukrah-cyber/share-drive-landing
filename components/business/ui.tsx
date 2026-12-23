"use client";

import { useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";

// Shared styling for the /business pages. Raw Tailwind with the site's brand hexes (shadcn tokens aren't wired).

export const inputClass =
  "w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#57370D] dark:focus:ring-[#E8B26A] transition-all disabled:opacity-60 aria-[invalid=true]:border-red-500";

export const compactInputClass =
  "w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#57370D] dark:focus:ring-[#E8B26A] disabled:opacity-60";

export const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2";

export const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 bg-[#57370D] hover:bg-[#3d2609] dark:bg-[#E8B26A] dark:hover:bg-[#d9a055] dark:text-[#1a1206] text-white px-6 py-3 rounded-xl font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#57370D] dark:focus-visible:ring-[#E8B26A] dark:focus-visible:ring-offset-[#0f0f0f]";

export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 px-4 py-2 rounded-xl font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

export const smallButtonClass =
  "inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const cardClass =
  "bg-white dark:bg-[#161616] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm";

export function Spinner({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path fill="currentColor" className="opacity-75" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && (
          <span className="text-red-500" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string; hasHint?: boolean };

export function TextInput({ id, error, hasHint, className = "", ...rest }: TextInputProps) {
  return (
    <input
      id={id}
      name={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : hasHint ? `${id}-hint` : undefined}
      className={`${inputClass} ${className}`}
      {...rest}
    />
  );
}

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & { id: string; error?: string };

export function SelectInput({ id, error, className = "", children, ...rest }: SelectInputProps) {
  return (
    <select
      id={id}
      name={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${inputClass} ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Alert({
  tone = "error",
  title,
  children,
  className = "",
}: {
  tone?: "error" | "success" | "warning" | "info";
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const tones = {
    error: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300",
    success:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300",
    warning:
      "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200",
    info: "bg-[#57370D]/5 dark:bg-[#E8B26A]/10 border-[#57370D]/20 dark:border-[#E8B26A]/30 text-[#57370D] dark:text-[#E8B26A]",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`border rounded-xl px-4 py-3 text-sm ${tones[tone]} ${className}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? "mt-1" : ""}>{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "amber" | "red" | "brown" | "blue" }) {
  const tones = {
    gray: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    green: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    red: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    brown: "bg-[#57370D]/10 text-[#57370D] dark:bg-[#E8B26A]/15 dark:text-[#E8B26A]",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for browsers without the async clipboard API
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand("copy");
      } catch {
        return;
      } finally {
        el.remove();
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={className || `${smallButtonClass} bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700`}
      aria-label={copied ? "Copied" : label}
    >
      <span aria-live="polite">{copied ? "Copied!" : label}</span>
    </button>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center py-12 px-6">
      <p className="font-semibold text-gray-900 dark:text-white">{title}</p>
      {children && <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">{children}</div>}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-between gap-3 px-4 py-3 border-t border-gray-200 dark:border-gray-800" aria-label="Pagination">
      <button
        type="button"
        className={secondaryButtonClass}
        disabled={disabled || page <= 0}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm text-gray-600 dark:text-gray-400">
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        className={secondaryButtonClass}
        disabled={disabled || page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

export const tableClass = "w-full text-sm text-left";
export const thClass =
  "px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-[#1c1c1c] whitespace-nowrap";
export const tdClass = "px-4 py-3 align-top text-gray-700 dark:text-gray-300";
