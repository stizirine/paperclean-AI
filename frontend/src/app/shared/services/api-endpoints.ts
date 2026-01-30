type QueryParams = Record<string, string | number | boolean | undefined | null>;

const withQuery = (path: string, params?: QueryParams): string => {
  if (!params) return path;
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    searchParams.set(key, String(value));
  });
  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
};

export const ApiEndpoints = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    refreshToken: '/auth/refresh-token',
    forgotPassword: '/auth/forgot-password',
  },
  account: {
    profile: '/account/profile',
    subscription: '/account/subscription',
    billingPortal: '/account/billing/portal',
    billingSubscription: '/account/billing/subscription',
    dictionary: '/account/dictionary',
    dictionaryTerm: (id: string) => `/account/dictionary/${id}`,
  },
  billing: {
    checkout: '/billing/checkout',
  },
  analytics: {
    dashboard: '/analytics/dashboard',
  },
  humanizations: {
    list: (params?: QueryParams) => withQuery('/humanizations', params),
    rewrite: '/humanize/rewrite',
  },
  documents: {
    list: (params?: QueryParams) => withQuery('/documents', params),
    upload: '/documents/upload',
    uploadBatch: '/documents/upload-batch',
    status: (id: string) => `/documents/${id}/status`,
    report: (id: string) => `/documents/${id}/report`,
    versions: (id: string) => `/documents/${id}/versions`,
    version: (id: string, versionId: string) => `/documents/${id}/versions/${versionId}`,
    aiSuggestions: (id: string) => `/documents/${id}/ai-suggestions`,
  },
};
