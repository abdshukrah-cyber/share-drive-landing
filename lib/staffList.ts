import type { CompanyContribution, Invitee } from "./businessApi";
import { parseCsv } from "./csv";

// Turns a staff list (CSV or Excel) into rows we can preview and send.

export const MAX_ROWS = 5000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export interface StaffRow {
  line: number;
  invitee: Invitee;
  error?: string;
}

type Column = "email" | "phoneNumber" | "name" | "firstName" | "lastName" | "role" | "monthlyBudget" | "department" | "companyPays";

const HEADERS: Record<string, Column> = {
  email: "email",
  emails: "email",
  emailaddress: "email",
  workemail: "email",
  staffemail: "email",
  companyemail: "email",
  officialemail: "email",
  mail: "email",
  phone: "phoneNumber",
  phonenumber: "phoneNumber",
  phoneno: "phoneNumber",
  mobile: "phoneNumber",
  mobilenumber: "phoneNumber",
  name: "name",
  fullname: "name",
  staffname: "name",
  employeename: "name",
  firstname: "firstName",
  lastname: "lastName",
  surname: "lastName",
  role: "role",
  monthlybudget: "monthlyBudget",
  budget: "monthlyBudget",
  monthlylimit: "monthlyBudget",
  department: "department",
  dept: "department",
  companypays: "companyPays",
  companyshare: "companyPays",
  contribution: "companyPays",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string) {
  return EMAIL_RE.test(value.trim());
}

const money = (raw: string) => {
  const text = raw.replace(/ngn|naira|[₦,\s]/gi, "").replace(/^n(?=\d)/i, "");
  return text === "" ? NaN : Number(text);
};

/**
 * "full", "50%", "1000" or "₦1,000". Excel stores a cell showing 50% as 0.5, so a number up to 1 is a
 * percentage. A bare 2-100 could mean either, so it is refused rather than guessed.
 */
export function parseContribution(raw: string): { value?: CompanyContribution; error?: string } {
  const text = raw.trim();
  if (/^(full|all|full payment)$/i.test(text)) return { value: { type: "FULL" } };
  if (text.endsWith("%")) {
    const percent = Number(text.slice(0, -1).trim());
    if (!(percent >= 1 && percent <= 100)) return { error: "company pays must be from 1% to 100%" };
    return { value: percent === 100 ? { type: "FULL" } : { type: "PERCENTAGE", value: percent } };
  }
  const amount = money(text);
  if (Number.isNaN(amount) || amount <= 0) {
    return { error: `company pays "${text}" should look like full, 50% or 1000` };
  }
  if (amount <= 1) {
    const percent = Math.round(amount * 10000) / 100;
    if (percent < 1) return { error: "company pays must be from 1% to 100%" };
    return { value: percent === 100 ? { type: "FULL" } : { type: "PERCENTAGE", value: percent } };
  }
  if (amount <= 100 && !/[₦n]/i.test(text)) {
    return { error: `company pays "${text}" is unclear: write ${text}% for a percentage or ₦${text} for an amount` };
  }
  return { value: { type: "FIXED", value: amount } };
}

export function rowsFromTable(table: string[][], allowAdmin: boolean): { rows: StaffRow[]; error?: string } {
  const lines = table
    .map((cells, i) => ({ line: i + 1, cells: cells.map((c) => c.trim()) }))
    .filter((l) => l.cells.some(Boolean));
  if (lines.length === 0) return { rows: [], error: "That file is empty." };

  let header = lines[0].cells.map((h) => HEADERS[h.toLowerCase().replace(/[^a-z]/g, "")] as Column | undefined);
  let body = lines.slice(1);
  if (!header.includes("email") && !header.includes("phoneNumber")) {
    // A plain list of addresses with no header row is fine too.
    const emailColumn = lines[0].cells.findIndex(isValidEmail);
    if (emailColumn < 0) {
      return { rows: [], error: "We couldn't find an email column. Name the first row's column “email”, or use the template." };
    }
    header = lines[0].cells.map((_, i) => (i === emailColumn ? "email" : undefined));
    body = lines;
  }
  if (body.length === 0) return { rows: [], error: "The file has a header row but no staff under it." };
  if (body.length > MAX_ROWS) {
    return { rows: [], error: `That's more than ${MAX_ROWS.toLocaleString("en-NG")} staff. Split the file and upload it in parts.` };
  }

  const seen = new Map<string, number>();
  const rows = body.map(({ line, cells }) => {
    const invitee: Invitee = {};
    const errors: string[] = [];
    let firstName = "";
    let lastName = "";
    header.forEach((column, i) => {
      const raw = cells[i] ?? "";
      if (!column || !raw) return;
      if (column === "monthlyBudget") {
        const n = money(raw);
        if (Number.isNaN(n) || n < 0) errors.push(`monthly budget "${raw}" isn't an amount`);
        else invitee.monthlyBudget = n;
      } else if (column === "companyPays") {
        const parsed = parseContribution(raw);
        if (parsed.error) errors.push(parsed.error);
        else invitee.contribution = parsed.value;
      } else if (column === "role") {
        const role = raw.toUpperCase();
        if (role === "STAFF") invitee.role = "STAFF";
        else if (role === "ADMIN" && allowAdmin) invitee.role = "ADMIN";
        else if (role === "ADMIN") errors.push("only the owner can add admins");
        else errors.push(`unknown role "${raw}" (use staff or admin)`);
      } else if (column === "firstName") firstName = raw;
      else if (column === "lastName") lastName = raw;
      else if (column === "email") invitee.email = raw.toLowerCase();
      else invitee[column] = raw;
    });
    if (!invitee.name && (firstName || lastName)) invitee.name = `${firstName} ${lastName}`.trim();

    if (!invitee.email && !invitee.phoneNumber) errors.push("email is missing");
    if (invitee.email && !isValidEmail(invitee.email)) errors.push("email isn't valid");
    const key = invitee.email || invitee.phoneNumber;
    if (key) {
      const first = seen.get(key);
      if (first) errors.push(`same as row ${first}`);
      else seen.set(key, line);
    }
    return { line, invitee, error: errors.length ? errors.join("; ") : undefined };
  });
  return { rows };
}

export async function readStaffFile(file: File, allowAdmin: boolean): Promise<{ rows: StaffRow[]; error?: string }> {
  if (file.size > MAX_FILE_BYTES) return { rows: [], error: "That file is too large (max 5 MB)." };
  const extension = file.name.toLowerCase().split(".").pop();
  if (extension === "xls") {
    return { rows: [], error: "Old .xls files aren't supported. In Excel, choose Save As and pick .xlsx or .csv." };
  }
  if (extension === "xlsx") {
    try {
      const { default: readXlsxFile } = await import("read-excel-file");
      const sheet = await readXlsxFile(file);
      return rowsFromTable(sheet.map((row) => row.map((cell) => (cell == null ? "" : String(cell)))), allowAdmin);
    } catch {
      return { rows: [], error: "We couldn't open that Excel file. Save it again as .xlsx or .csv and retry." };
    }
  }
  if (extension === "csv" || extension === "txt") return rowsFromTable(parseCsv(await file.text()), allowAdmin);
  return { rows: [], error: "Upload a .csv or .xlsx file." };
}
