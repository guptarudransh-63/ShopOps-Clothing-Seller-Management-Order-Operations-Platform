const API_BASE = '/api/v1';

export class ApiError extends Error {
  status: number;
  errors?: any;
  constructor(message: string, status: number, errors?: any) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('shopops_token');
  const currentBusinessId = localStorage.getItem('shopops_business_id');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (currentBusinessId) {
    headers['x-business-id'] = currentBusinessId;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return {} as T;
  }

  // Handle file downloads
  const contentType = response.headers.get('content-type');
  if (contentType && (contentType.includes('application/pdf') || contentType.includes('text/csv'))) {
    if (!response.ok) throw new ApiError('File download failed', response.status);
    const blob = await response.blob();
    return blob as any;
  }

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(json.message || 'Request failed', response.status, json.errors);
  }

  return json.data !== undefined ? json.data : json;
}
