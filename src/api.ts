export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'ShopSphere',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(path, {
      ...options,
      headers,
      credentials: 'include',
    });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const obj = (payload && typeof payload === 'object' ? payload : {}) as {
        error?: string;
        field_errors?: Record<string, string>;
      };
      return {
        ok: false,
        status: response.status,
        data: null,
        error: obj.error || `Request failed (${response.status}).`,
        fieldErrors: obj.field_errors || {},
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload as T,
      error: null,
      fieldErrors: {},
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Network error. Please check your connection and try again.',
      fieldErrors: {},
    };
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatOrderDate(isoOrSqliteDate: string): string {
  const normalized = isoOrSqliteDate.includes('T')
    ? isoOrSqliteDate
    : `${isoOrSqliteDate.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrSqliteDate;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
