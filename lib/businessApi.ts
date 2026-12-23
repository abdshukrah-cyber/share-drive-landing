// Client for the ShareDrive for Business endpoints on Lapel (/api/v1/web/companies).
// See Lapel/docs/COMPANY_ACCOUNTS.md. Browser-only: token lives in localStorage.

export const LAPEL_API_URL = (
  process.env.NEXT_PUBLIC_LAPEL_API_URL || "https://api.sharedrive.ng/lapel/api/v1/web"
).replace(/\/+$/, "");

const TOKEN_KEY = "sd_business_token";
const USER_KEY = "sd_business_user";
export const FUNDING_PROVIDER_KEY = "sd_business_funding_provider";

// ---------- types (mirror Lapel's company DTOs) ----------

export type CompanyStatus = "PENDING_APPROVAL" | "ACTIVE" | "SUSPENDED" | "REJECTED";
export type CompanyMemberRole = "OWNER" | "ADMIN" | "STAFF";
export type CompanyInviteStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

// Spring may serialise LocalDateTime as an ISO string or as [y, m, d, h, min, s, nanos].
export type ApiDate = string | number[] | null | undefined;

export interface BusinessUser {
  id: string;
  username?: string;
  email?: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  profilePicture?: string;
}

export interface CompanyDiscount {
  active: boolean;
  applicable: boolean;
  percentage: number;
  maxDiscountPerRide: number;
  startsAt?: ApiDate;
  endsAt?: ApiDate;
  note?: string | null;
}

/** What the company pays per ride; the staff member's own wallet covers the rest. FIXED is naira per booking. */
export interface CompanyContribution {
  type: "FULL" | "PERCENTAGE" | "FIXED";
  value?: number | null;
}

export interface Company {
  id: string;
  name: string;
  registrationNumber?: string | null;
  industry?: string | null;
  companySize?: string | null;
  address?: string | null;
  city?: string | null;
  website?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  ownerUserId?: string;
  status: CompanyStatus;
  statusReason?: string | null;
  approvedAt?: ApiDate;
  defaultMonthlyBudget?: number | null;
  contribution?: CompanyContribution | null;
  discount?: CompanyDiscount | null;
  activeMemberCount: number;
  createdAt?: ApiDate;
}

export interface CompanyMember {
  id: string;
  companyId: string;
  userId: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  profilePicture?: string | null;
  role: CompanyMemberRole;
  status: "ACTIVE" | "REMOVED";
  department?: string | null;
  monthlyBudget?: number | null;
  effectiveMonthlyBudget?: number | null;
  // Own rule (null = company default) and the one that applies.
  contribution?: CompanyContribution | null;
  effectiveContribution?: CompanyContribution | null;
  spentThisMonth: number;
  remainingThisMonth?: number | null;
  joinedAt?: ApiDate;
}

export interface MyCompany {
  company: Company;
  membership: CompanyMember;
  canBookCompanyRides: boolean;
  companyRidesUnavailableReason?: string | null;
  walletBalance?: number | null;
}

export interface CompanyProfileRequest {
  name: string;
  registrationNumber?: string | null;
  industry?: string | null;
  companySize?: string | null;
  address?: string | null;
  city?: string | null;
  website?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
}

export interface RegisterCompanyRequest {
  company: CompanyProfileRequest;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string | null;
  password: string;
  timeZone?: string;
}

export interface CompanyWallet {
  companyId: string;
  balance: number;
  availableBalance: number;
  currency: string;
  spentThisMonth: number;
}

export interface WalletTransaction {
  id: string;
  transactionId?: string;
  amount: number;
  preBalance?: number;
  postBalance?: number;
  type?: string;
  currency?: string;
  status?: string;
  source?: string;
  narration?: string;
  reference?: string;
  createdAt?: ApiDate;
}

export interface WalletTransactionPage {
  content: WalletTransaction[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface CompanyInvite {
  id: string;
  companyId: string;
  code: string;
  invitationLink?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  name?: string | null;
  role: CompanyMemberRole;
  monthlyBudget?: number | null;
  contribution?: CompanyContribution | null;
  department?: string | null;
  status: CompanyInviteStatus;
  expiresAt?: ApiDate;
  acceptedAt?: ApiDate;
  acceptedBy?: string | null;
  createdAt?: ApiDate;
}

export interface Invitee {
  email?: string;
  phoneNumber?: string;
  name?: string;
  role?: "STAFF" | "ADMIN";
  monthlyBudget?: number;
  contribution?: CompanyContribution;
  department?: string;
}

export interface InviteResult {
  created: CompanyInvite[];
  // Already on the list and not joined yet: settings changed, no new message sent.
  updated: CompanyInvite[];
  skipped: { email?: string | null; phoneNumber?: string | null; reason: string }[];
}

export interface CompanyInvitePreview {
  code: string;
  companyName: string;
  invitedName?: string | null;
  maskedEmail?: string | null;
  status: CompanyInviteStatus;
  valid: boolean;
  expiresAt?: ApiDate;
}

export interface CompanyRide {
  orderId: string;
  rideId?: string;
  passengerId: string;
  passengerName?: string | null;
  passengerEmail?: string | null;
  seatsBooked: number;
  grossFare: number;
  companyDiscountAmount: number;
  fare: number;
  companyShare: number;
  staffShare: number;
  // companyShare less anything refunded.
  companyCost: number;
  status: string;
  payment?: string | null;
  pickupAddress?: string | null;
  dropOffAddress?: string | null;
  requestedDepartureTime?: ApiDate;
  createdAt?: ApiDate;
}

export interface CompanyRidePage {
  content: CompanyRide[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  totalSpent: number;
}

export interface FundWalletRequest {
  amount: number;
  provider: string;
  currency: string;
  checkout_mode: string;
  redirect_url: string;
  payment_options?: string;
}

export type FundWalletResponse = Record<string, unknown>;

// ---------- errors ----------

export class ApiError extends Error {
  status: number;
  meta: Record<string, unknown> | null;
  data: unknown;

  constructor(message: string, status: number, meta: Record<string, unknown> | null = null, data: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.meta = meta;
    this.data = data;
  }

  get errorCode(): string | undefined {
    const code = this.meta?.errorCode;
    return typeof code === "string" ? code : undefined;
  }
}

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

// ---------- session ----------

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getCachedUser(): BusinessUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as BusinessUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user?: BusinessUser | null) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // storage blocked (private mode); the session just won't survive a reload
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/business/login")) return;
  window.location.href = "/business/login?expired=1";
}

// ---------- fetch core ----------

type Query = Record<string, string | number | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  auth?: boolean;
}

interface Envelope<T> {
  code?: number;
  message?: string;
  success?: boolean;
  data?: T;
  meta?: Record<string, unknown> | null;
  error?: string;
}

async function requestEnvelope<T>(path: string, { method = "GET", body, query, auth = true }: RequestOptions = {}): Promise<Envelope<T>> {
  let url = `${LAPEL_API_URL}${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("We couldn't reach ShareDrive. Check your connection and try again.", 0);
  }

  let payload: Envelope<T> | null = null;
  try {
    payload = (await res.json()) as Envelope<T>;
  } catch {
    payload = null;
  }

  const failed = !res.ok || payload?.success === false;
  if (failed) {
    const status = res.ok ? payload?.code ?? 400 : res.status;
    if (status === 401 && auth) {
      clearSession();
      redirectToLogin();
    }
    const message =
      payload?.message && payload.message !== "Success"
        ? payload.message
        : payload?.error || defaultMessage(status);
    throw new ApiError(message, status, payload?.meta ?? null, payload?.data ?? null);
  }

  return payload ?? {};
}

async function request<T>(path: string, options?: RequestOptions): Promise<T> {
  return ((await requestEnvelope<T>(path, options)).data ?? null) as T;
}

function defaultMessage(status: number): string {
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "Not found.";
  if (status >= 500) return "ShareDrive is having trouble right now. Please try again shortly.";
  return "Request failed. Please try again.";
}

// ---------- endpoints ----------

export async function login(identifier: string, password: string) {
  const data = await request<{ token: string; user: BusinessUser }>("/users/login", {
    method: "POST",
    body: { identifier, password },
    auth: false,
  });
  if (!data?.token) throw new ApiError("Sign-in failed. Please try again.", 500);
  saveSession(data.token, data.user);
  return data;
}

export async function registerCompany(body: RegisterCompanyRequest) {
  const data = await request<{ token: string; user: BusinessUser; company: Company }>("/companies/register", {
    method: "POST",
    body,
    auth: false,
  });
  if (data?.token) saveSession(data.token, data.user);
  return data;
}

export const createCompany = (body: CompanyProfileRequest) =>
  request<Company>("/companies", { method: "POST", body });

// Returns null when the signed-in user isn't in a company (404).
export async function getMyCompany(): Promise<MyCompany | null> {
  try {
    return await request<MyCompany>("/companies/me");
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export const updateCompany = (id: string, body: CompanyProfileRequest) =>
  request<Company>(`/companies/${encodeURIComponent(id)}`, { method: "PUT", body });

export const updatePolicy = (
  id: string,
  body: { contribution: CompanyContribution; defaultMonthlyBudget: number | null }
) => request<Company>(`/companies/${encodeURIComponent(id)}/policy`, { method: "PUT", body });

export const getCompanyWallet = (id: string) =>
  request<CompanyWallet>(`/companies/${encodeURIComponent(id)}/wallet`);

export const fundCompanyWallet = (id: string, body: FundWalletRequest) =>
  request<FundWalletResponse>(`/companies/${encodeURIComponent(id)}/wallet/fund`, { method: "POST", body });

export const verifyCompanyFunding = (
  id: string,
  body: { provider: string; reference?: string; transaction_id?: string }
) => request<Record<string, unknown> | null>(`/companies/${encodeURIComponent(id)}/wallet/fund/verify`, { method: "POST", body });

export async function getWalletTransactions(id: string, page = 0, size = 10): Promise<WalletTransactionPage> {
  const { data, meta } = await requestEnvelope<WalletTransaction[]>(
    `/companies/${encodeURIComponent(id)}/wallet/transactions`,
    { query: { page, size } }
  );
  return {
    content: data ?? [],
    page: Number(meta?.page ?? page),
    size: Number(meta?.size ?? size),
    totalElements: Number(meta?.totalElements ?? data?.length ?? 0),
    totalPages: Number(meta?.totalPages ?? 1),
    hasNext: meta?.hasNext === true,
  };
}

export const getMembers = (id: string) =>
  request<CompanyMember[]>(`/companies/${encodeURIComponent(id)}/members`);

export const updateMember = (
  id: string,
  memberId: string,
  body: { role?: CompanyMemberRole; monthlyBudget?: number; useCompanyDefaultBudget?: boolean; contribution?: CompanyContribution; useCompanyDefaultContribution?: boolean; department?: string }
) =>
  request<CompanyMember>(`/companies/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, {
    method: "PUT",
    body,
  });

export const removeMember = (id: string, memberId: string) =>
  request<null>(`/companies/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, { method: "DELETE" });

export const inviteStaff = (id: string, invites: Invitee[]) =>
  request<InviteResult>(`/companies/${encodeURIComponent(id)}/invites`, { method: "POST", body: { invites } });

export const getInvites = (id: string) =>
  request<CompanyInvite[]>(`/companies/${encodeURIComponent(id)}/invites`);

export const revokeInvite = (id: string, inviteId: string) =>
  request<CompanyInvite>(`/companies/${encodeURIComponent(id)}/invites/${encodeURIComponent(inviteId)}`, {
    method: "DELETE",
  });

export const resendInvite = (id: string, inviteId: string) =>
  request<CompanyInvite>(`/companies/${encodeURIComponent(id)}/invites/${encodeURIComponent(inviteId)}/resend`, {
    method: "POST",
  });

export const getCompanyRides = (
  id: string,
  params: { memberUserId?: string; from?: string; to?: string; page?: number; size?: number }
) => request<CompanyRidePage>(`/companies/${encodeURIComponent(id)}/rides`, { query: params });

export const previewInvite = (code: string) =>
  request<CompanyInvitePreview>(`/companies/join/${encodeURIComponent(code)}`, { auth: false });

// ---------- formatting ----------

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

export function formatNaira(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return nairaFormatter.format(n);
}

export function describeContribution(c: CompanyContribution | null | undefined): string {
  if (c?.type === "PERCENTAGE") return `${c.value ?? 0}% of the fare`;
  if (c?.type === "FIXED") return `Up to ${formatNaira(c.value ?? 0)} per ride`;
  return "Full fare";
}

export function parseApiDate(value: ApiDate): Date | null {
  if (!value) return null;
  if (Array.isArray(value)) {
    const [y, m = 1, d = 1, h = 0, min = 0, s = 0] = value;
    return new Date(y, m - 1, d, h, min, s);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: ApiDate, withTime = false): string {
  const date = parseApiDate(value);
  if (!date) return "—";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

// Same rule as Lapel signup (UserServiceImpl.PASSWORD_PATTERN): only these special characters count.
export const PASSWORD_RULE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=])(?=\S+$).{8,}$/;
export const PASSWORD_HINT =
  "At least 8 characters with an uppercase letter, a lowercase letter, a number and one of @ # $ % ^ & + = (no spaces).";
