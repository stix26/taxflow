// In Capacitor (mobile), the API needs the full URL since there's no Vite proxy.
// In browser dev mode, Vite proxies /api to localhost:3001.
// For production, set VITE_API_URL to your deployed backend URL.
const isCapacitor = typeof (window as any).Capacitor !== 'undefined' && (window as any).Capacitor.isNative;
const API_BASE = isCapacitor
  ? (import.meta.env.VITE_API_URL || 'http://10.0.2.2:3001/api') // Android emulator uses 10.0.2.2 for host localhost
  : '/api';

// Timeout for fetch requests
const REQUEST_TIMEOUT = 15000; // 15 seconds

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

class NetworkError extends Error {
  constructor() {
    super('Unable to connect to server. Please check your connection.');
    this.name = 'NetworkError';
  }
}

class RateLimitError extends Error {
  retryAfter: number;
  constructor(retryAfter: number = 60) {
    super('Too many requests. Please wait before trying again.');
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

function sanitizeString(input: string): string {
  // Strip HTML tags and trim
  return input.replace(/<[^>]*>/g, '').trim();
}

function sanitizeNumber(input: number, max: number = 10_000_000): number {
  // Clamp to reasonable range and ensure finite
  if (!isFinite(input) || isNaN(input)) return 0;
  return Math.max(0, Math.min(input, max));
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // AbortController for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const baseUrl = endpoint.startsWith('/engine') ? '' : API_BASE;
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = parseInt(response.headers.get('Retry-After') || '60', 10);
      throw new RateLimitError(retryAfter);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    let data: any;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = { error: await response.text() };
    }

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    return data as T;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError || error instanceof RateLimitError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408);
    }

    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new NetworkError();
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      0
    );
  }
}

// Auth API
export interface AuthResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; fullName: string };
}

export interface LoginResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: { id: string; email: string; fullName: string };
}

export interface UserResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    totpEnabled: boolean;
    createdAt: string;
    organizations: Organization[];
  };
}

export const authApi = {
  register: (email: string, password: string, fullName: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: sanitizeString(email),
        password,
        fullName: sanitizeString(fullName).slice(0, 100),
      }),
    }),

  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: sanitizeString(email),
        password,
      }),
    }),

  refresh: (refreshToken: string) =>
    request<{ accessToken: string; refreshToken: string; expiresIn: number }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),

  logout: (refreshToken: string) =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),

  getMe: () => request<UserResponse>('/auth/me'),
};

// Tax API
export interface TaxProfile {
  id?: string;
  filingStatus: string;
  annualIncome: number;
  additionalIncome: number;
  traditional401k: number;
  roth401k: number;
  traditionalIra: number;
  rothIra: number;
  hsaContributions: number;
  itemizedDeductions: number;
  dependents: number;
  childTaxCreditEligible: boolean;
  federalTaxWithheld: number;
  stateTaxWithheld: number;
  estimatedTaxPayments: number;
}

export interface BracketDetail {
  bracket: { min: number; max: number; rate: number };
  amountInBracket: number;
  taxInBracket: number;
}

export interface TaxCalculationResult {
  totalIncome: number;
  preTaxDeductions: number;
  adjustedGrossIncome: number;
  standardDeduction: number;
  itemizedDeductions: number;
  totalDeductions: number;
  usedStandardDeduction: boolean;
  taxableIncome: number;
  bracketDetails: BracketDetail[];
  totalTax: number;
  marginalTaxRate: number;
  effectiveTaxRate: number;
  childTaxCredit: number;
  totalCredits: number;
  netTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  totalPayrollTax: number;
  effectivePayrollTaxRate: number;
  totalTaxBurden: number;
  estimatedRefundOrOwing: number;
}

export interface CalculationHistoryItem {
  id: string;
  calculationDate: string;
  totalIncome: number;
  taxableIncome: number;
  totalTax: number;
  effectiveTaxRate: number;
  estimatedRefundOrOwing: number;
}

function sanitizeProfile(data: TaxProfile): TaxProfile {
  const maxIncome = 10_000_000;
  return {
    ...data,
    annualIncome: sanitizeNumber(data.annualIncome, maxIncome),
    additionalIncome: sanitizeNumber(data.additionalIncome, maxIncome),
    traditional401k: sanitizeNumber(data.traditional401k, 100_000),
    roth401k: sanitizeNumber(data.roth401k, 100_000),
    traditionalIra: sanitizeNumber(data.traditionalIra, 100_000),
    rothIra: sanitizeNumber(data.rothIra, 100_000),
    hsaContributions: sanitizeNumber(data.hsaContributions, 100_000),
    itemizedDeductions: sanitizeNumber(data.itemizedDeductions, maxIncome),
    dependents: Math.max(0, Math.min(Math.round(data.dependents), 50)),
    federalTaxWithheld: sanitizeNumber(data.federalTaxWithheld, maxIncome),
    stateTaxWithheld: sanitizeNumber(data.stateTaxWithheld, maxIncome),
    estimatedTaxPayments: sanitizeNumber(data.estimatedTaxPayments, maxIncome),
  };
}

export const taxApi = {
  getProfile: () =>
    request<{ profile: TaxProfile | null }>('/tax/profile'),

  saveProfile: (data: TaxProfile) =>
    request<{ message: string; profileId: string }>('/tax/profile', {
      method: 'POST',
      body: JSON.stringify(sanitizeProfile(data)),
    }),

  calculate: (data: TaxProfile) =>
    request<{ calculation: TaxCalculationResult; calculationId: string }>('/tax/calculate', {
      method: 'POST',
      body: JSON.stringify(sanitizeProfile(data)),
    }),

  getHistory: () =>
    request<{ calculations: CalculationHistoryItem[] }>('/tax/history'),

  getCalculation: (id: string) =>
    request<{ calculation: TaxCalculationResult }>(`/tax/calculation/${id}`),
};

// Document API
export interface DocumentInfo {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  description: string;
  uploadedAt: string;
}

export interface UploadResponse {
  message: string;
  document: DocumentInfo;
}

export const documentApi = {
  list: () =>
    request<{ documents: DocumentInfo[] }>('/tax/documents'),

  upload: async (file: File, description: string = ''): Promise<UploadResponse> => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('description', sanitizeString(description).slice(0, 500));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s for uploads

    try {
      const response = await fetch(`${API_BASE}/tax/documents/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          // No Content-Type for FormData — browser sets it with boundary
        },
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get('Retry-After') || '60', 10);
        throw new RateLimitError(retryAfter);
      }

      let data: any;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = { error: await response.text() };
      }

      if (!response.ok) {
        throw new ApiError(
          data.error || `Upload failed with status ${response.status}`,
          response.status
        );
      }

      return data as UploadResponse;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof ApiError || error instanceof RateLimitError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError('Upload timed out. Please try again.', 408);
      }
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        throw new NetworkError();
      }
      throw new ApiError(
        error instanceof Error ? error.message : 'Upload failed',
        0
      );
    }
  },

  download: async (id: string, fileName: string): Promise<void> => {
    const token = localStorage.getItem('token');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${API_BASE}/tax/documents/${id}/download`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorMsg = 'Download failed';
        try {
          const data = await response.json();
          errorMsg = data.error || errorMsg;
        } catch {}
        throw new ApiError(errorMsg, response.status);
      }

      // Get the blob from the response
      const blob = await response.blob();

      // Create a blob URL and trigger download
      const blobUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();

      // Clean up after a short delay
      setTimeout(() => {
        document.body.removeChild(anchor);
        window.URL.revokeObjectURL(blobUrl);
      }, 100);
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof ApiError || error instanceof RateLimitError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError('Download timed out. Please try again.', 408);
      }
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        throw new NetworkError();
      }
      throw new ApiError(
        error instanceof Error ? error.message : 'Download failed',
        0
      );
    }
  },

  delete: (id: string) =>
    request<{ message: string }>(`/tax/documents/${id}`, {
      method: 'DELETE',
    }),
};

// ============================================================
// SESSIONS API
// ============================================================
export interface Session {
  id: string;
  device_info: string;
  ip_address: string;
  last_used_at: string;
  created_at: string;
}

export const sessionApi = {
  list: () => request<{ sessions: Session[] }>('/sessions'),
  revoke: (id: string) =>
    request<{ message: string }>(`/sessions/${id}`, { method: 'DELETE' }),
  revokeAll: () =>
    request<{ message: string }>('/sessions', { method: 'DELETE' }),
};

// ============================================================
// 2FA API
// ============================================================
export interface TwoFASetupResponse {
  secret: string;
  qrCode: string;
}

export interface TwoFAStatusResponse {
  enabled: boolean;
}

export const twofaApi = {
  setup: () =>
    request<TwoFASetupResponse>('/2fa/setup', { method: 'POST' }),
  verify: (token: string) =>
    request<{ message: string }>('/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  validate: (token: string) =>
    request<{ valid: boolean }>('/2fa/validate', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  disable: (token: string) =>
    request<{ message: string }>('/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  status: () => request<TwoFAStatusResponse>('/2fa/status'),
};

// ============================================================
// ADMIN API
// ============================================================
export interface SystemStats {
  total_users: number;
  total_organizations: number;
  total_calculations: number;
  total_documents: number;
  total_audit_events: number;
  total_api_keys: number;
  total_webhooks: number;
}

export interface AuditEvent {
  id: string;
  user_id: string;
  org_id: string;
  action: string;
  resource: string;
  resource_id: string;
  details: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
  email: string;
  full_name: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  totp_enabled: number;
  email_verified: number;
  created_at: string;
}

export const adminApi = {
  stats: () => request<{ stats: SystemStats }>('/admin/stats'),
  users: (page = 1, limit = 50) =>
    request<{ users: AdminUser[]; total: number; page: number; limit: number }>(
      `/admin/users?page=${page}&limit=${limit}`
    ),
  auditLog: (page = 1, limit = 50) =>
    request<{ events: AuditEvent[]; total: number; page: number; limit: number }>(
      `/admin/audit-log?page=${page}&limit=${limit}`
    ),
};

// ============================================================
// ORGANIZATIONS API
// ============================================================
export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan?: string;
  role?: string;
  member_count?: number;
  api_key_count?: number;
  webhook_count?: number;
  created_at?: string;
}

export interface OrgMember {
  id: string;
  email: string;
  full_name: string;
  role: string;
  joined_at: string;
}

export const orgApi = {
  list: () => request<{ organizations: Organization[] }>('/orgs'),
  get: (id: string) =>
    request<{ organization: Organization; members: OrgMember[] }>(`/orgs/${id}`),
  create: (name: string) =>
    request<{ id: string; name: string; slug: string }>('/orgs', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  update: (id: string, name: string) =>
    request<{ message: string }>(`/orgs/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),
  delete: (id: string) =>
    request<{ message: string }>(`/orgs/${id}`, { method: 'DELETE' }),
  inviteMember: (orgId: string, email: string, role: string) =>
    request<{ message: string; userId: string; role: string }>(
      `/orgs/${orgId}/members`,
      { method: 'POST', body: JSON.stringify({ email, role }) }
    ),
  updateMember: (orgId: string, userId: string, role: string) =>
    request<{ message: string }>(`/orgs/${orgId}/members/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  removeMember: (orgId: string, userId: string) =>
    request<{ message: string }>(`/orgs/${orgId}/members/${userId}`, {
      method: 'DELETE',
    }),
};

// ============================================================
// API KEYS API
// ============================================================
export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string;
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface ApiKeyCreateResponse {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  fullKey: string;
  createdAt: string;
}

export const apiKeyApi = {
  list: () => request<{ apiKeys: ApiKey[] }>('/api-keys'),
  create: (name: string, scopes: string[] = ['tax:read'], orgId?: string) =>
    request<ApiKeyCreateResponse>('/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name, scopes, orgId }),
    }),
  revoke: (id: string) =>
    request<{ message: string }>(`/api-keys/${id}`, { method: 'DELETE' }),
};

// ============================================================
// WEBHOOKS API
// ============================================================
export interface Webhook {
  id: string;
  url: string;
  events: string;
  active: number;
  last_success_at: string | null;
  last_failure_at: string | null;
  created_at: string;
}

export interface WebhookCreateResponse {
  id: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
}

export interface WebhookDelivery {
  id: string;
  event: string;
  status: string;
  response_code: number;
  created_at: string;
}

export const webhookApi = {
  list: () => request<{ webhooks: Webhook[] }>('/webhooks'),
  create: (url: string, events: string[]) =>
    request<WebhookCreateResponse>('/webhooks', {
      method: 'POST',
      body: JSON.stringify({ url, events }),
    }),
  update: (id: string, data: { url?: string; events?: string[]; active?: boolean }) =>
    request<{ message: string }>(`/webhooks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    request<{ message: string }>(`/webhooks/${id}`, { method: 'DELETE' }),
  deliveries: (id: string) =>
    request<{ deliveries: WebhookDelivery[] }>(`/webhooks/${id}/deliveries`),
};

// ============================================================
// EXPORT API
// ============================================================
export const exportApi = {
  userData: () => request<any>('/export/user-data'),
  calculationsCsv: () => {
    const base = API_BASE;
    window.open(`${base}/export/calculations/csv`, '_blank');
  },
  deleteAccount: () =>
    request<{ message: string }>('/export/user-data', { method: 'DELETE' }),
};

// ============================================================
// ENGINE API — Dart Tax Engine (port 8080 via proxy)
// ============================================================
const ENGINE_BASE = '/engine';

export interface EntityData {
  id?: string;
  org_id?: string;
  name: string;
  ein: string;
  entity_type: 's_corporation' | 'c_corporation' | 'partnership' | 'llc' | 'sole_proprietorship';
  fiscal_year_end?: string;
  state?: string;
  accounting_method?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state_code?: string;
  zip?: string;
  phone?: string;
  email?: string;
  date_formed?: string;
  is_active?: boolean;
  naics_code?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ShareholderData {
  id?: string;
  entity_id?: string;
  name: string;
  ownership_pct: number;
  shares_owned: number;
  share_type: string;
  stock_basis?: number;
  debt_basis?: number;
}

export interface TaxReturnData {
  id: string;
  entity_id: string;
  tax_year: number;
  return_type: string;
  status: string;
  total_income: number;
  total_deductions: number;
  taxable_income: number;
  total_tax: number;
  return_json?: any;
  created_at: string;
}

export interface K1RecordData {
  id: string;
  return_id: string;
  shareholder_id: string;
  tax_year: number;
  k1_type: string;
  status: string;
  ordinary_income: number;
  interest_income: number;
  dividend_income: number;
}

export const engineApi = {
  // Entities
  listEntities: () => request<{ data: EntityData[] }>(`${ENGINE_BASE}/entities`),
  getEntity: (id: string) => request<{ data: EntityData }>(`${ENGINE_BASE}/entities/${id}`),
  createEntity: (entity: Partial<EntityData>) =>
    request<{ data: EntityData }>(`${ENGINE_BASE}/entities`, {
      method: 'POST', body: JSON.stringify(entity),
    }),
  updateEntity: (id: string, entity: Partial<EntityData>) =>
    request<{ data: EntityData }>(`${ENGINE_BASE}/entities/${id}`, {
      method: 'PUT', body: JSON.stringify(entity),
    }),
  deleteEntity: (id: string) =>
    request<{ data: any }>(`${ENGINE_BASE}/entities/${id}`, { method: 'DELETE' }),
  computeReturn: (id: string, taxYear: number) =>
    request<{ data: any }>(`${ENGINE_BASE}/entities/${id}/compute`, {
      method: 'POST', body: JSON.stringify({ tax_year: taxYear }),
    }),
  // Returns
  listReturns: (entityId: string) =>
    request<{ data: TaxReturnData[] }>(`${ENGINE_BASE}/entities/${entityId}/returns`),
  getReturn: (entityId: string, returnId: string) =>
    request<{ data: TaxReturnData }>(`${ENGINE_BASE}/entities/${entityId}/returns/${returnId}`),
  getScheduleK: (entityId: string, returnId: string) =>
    request<{ data: any }>(`${ENGINE_BASE}/entities/${entityId}/returns/${returnId}/schedule-k`),
  // Shareholders
  listShareholders: (entityId: string) =>
    request<{ data: ShareholderData[] }>(`${ENGINE_BASE}/entities/${entityId}/shareholders`),
  createShareholder: (entityId: string, sh: Partial<ShareholderData>) =>
    request<{ data: ShareholderData }>(`${ENGINE_BASE}/entities/${entityId}/shareholders`, {
      method: 'POST', body: JSON.stringify(sh),
    }),
  // K-1s
  generateK1s: (entityId: string, returnId: string) =>
    request<{ data: K1RecordData[] }>(`${ENGINE_BASE}/entities/${entityId}/returns/${returnId}/k1s`, {
      method: 'POST',
    }),
  listK1s: (entityId: string, returnId: string) =>
    request<{ data: K1RecordData[] }>(`${ENGINE_BASE}/entities/${entityId}/returns/${returnId}/k1s`),
  // Depreciation
  listDepreciation: (entityId: string) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/depreciation`),
  createDepreciation: (entityId: string, asset: any) =>
    request<{ data: any }>(`${ENGINE_BASE}/entities/${entityId}/depreciation`, {
      method: 'POST', body: JSON.stringify(asset),
    }),
  computeDepreciation: (entityId: string) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/depreciation/compute`, {
      method: 'POST',
    }),
  // Payroll
  listPayroll: (entityId: string) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/payroll`),
  createPayroll: (entityId: string, record: any) =>
    request<{ data: any }>(`${ENGINE_BASE}/entities/${entityId}/payroll`, {
      method: 'POST', body: JSON.stringify(record),
    }),
  // State
  computeApportionment: (entityId: string, data: any) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/state/apportionment`, {
      method: 'POST', body: JSON.stringify(data),
    }),
  listApportionment: (entityId: string) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/state/apportionment`),
  // Carryovers
  listCarryovers: (entityId: string) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/carryovers`),
  processNol: (entityId: string, data: any) =>
    request<{ data: any[] }>(`${ENGINE_BASE}/entities/${entityId}/carryovers/process-nol`, {
      method: 'POST', body: JSON.stringify(data),
    }),
};
