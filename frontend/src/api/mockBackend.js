/**
 * Real API Adapter & Client Layer
 * Replaces the mock in-browser storage with real API calls to the backend.
 * Uses import.meta.env.VITE_API_URL (with fallback to VITE_API_BASE_URL).
 */

const envObj = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : (typeof process !== 'undefined' && process.env ? process.env : {});

export const BACKEND_URL = (
  envObj.VITE_API_URL ||
  envObj.VITE_API_BASE_URL ||
  'http://localhost:3000'
).replace(/\/+$/, '');

export const DEFAULT_API_KEY =
  envObj.VITE_API_KEY || 'ak_7527482f47e1e65a3a274ab9e22eba5f';

// In-memory cache & in-flight promise tracker for location hierarchy calls
const apiLocationCache = new Map();
const inFlightLocationRequests = new Map();

/**
 * Global Fetch Interceptor / Proxy
 * Transparently forwards all frontend /api/* requests to the real backend server.
 */
export function setupMockBackend() {
  if (typeof window === 'undefined' || !window.fetch) return;
  const originalFetch = window.fetch.bind(window);

  // Prevent multiple wrapping if called repeatedly
  if (window.__realApiInterceptorInstalled) return;
  window.__realApiInterceptorInstalled = true;

  const customFetch = async function (input, init = {}) {
    let url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);

    // Normalize paths: strip leading "undefined/api" or protocol host if relative
    if (url.startsWith('undefined/')) {
      url = url.replace('undefined/', '/');
    }

    // Only intercept requests destined for the /api routes
    const isApiRoute = url.includes('/api/') || url.startsWith('/api/');
    if (!isApiRoute) {
      return originalFetch(input, init);
    }

    const method = (init.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();

    // Parse URL pathname and query
    let pathname = '';
    let search = '';
    try {
      const parsed = new URL(url, 'https://dummy-base.local');
      pathname = parsed.pathname;
      search = parsed.search;
    } catch (_) {
      pathname = url.split('?')[0];
      search = url.includes('?') ? '?' + url.split('?')[1] : '';
    }

    // Ensure pathname begins with /api/
    const apiIndex = pathname.indexOf('/api/');
    if (apiIndex !== -1) {
      pathname = pathname.substring(apiIndex);
    }

    // Clone headers
    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : {}));

    // Only inspect/clone body for mutating requests (POST, PUT, PATCH, DELETE)
    let rawBody = undefined;
    let parsedBody = null;
    if (method !== 'GET' && method !== 'HEAD') {
      rawBody = init.body !== undefined ? init.body : (input instanceof Request ? await input.clone().text() : undefined);
      if (rawBody && typeof rawBody === 'string') {
        try {
          parsedBody = JSON.parse(rawBody);
        } catch (_) {
          parsedBody = null;
        }
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 1. LOCATION ENDPOINTS (/api/v1/...)
    // Backend requires X-API-Key header for /api/v1 routes (except /api/v1/logs)
    // Add in-memory & sessionStorage cache and in-flight deduplication
    // ──────────────────────────────────────────────────────────────────────────
    if (pathname.startsWith('/api/v1/') && pathname !== '/api/v1/logs') {
      const currentApiKey = headers.get('x-api-key');
      if (!currentApiKey || currentApiKey === 'pk_live_default') {
        headers.set('x-api-key', DEFAULT_API_KEY);
      }

      if (method === 'GET') {
        const cacheKey = `${pathname}${search}`;
        if (apiLocationCache.has(cacheKey)) {
          const cachedJson = apiLocationCache.get(cacheKey);
          return new Response(JSON.stringify(cachedJson), {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'X-Cache': 'HIT' }
          });
        }

        // Check sessionStorage for states
        if (pathname === '/api/v1/states') {
          try {
            const rawStored = sessionStorage.getItem('village_api_cache_states');
            if (rawStored) {
              const parsedStates = JSON.parse(rawStored);
              if (Array.isArray(parsedStates) && parsedStates.length > 0) {
                const syntheticResp = { success: true, count: parsedStates.length, data: parsedStates };
                apiLocationCache.set(cacheKey, syntheticResp);
                return new Response(JSON.stringify(syntheticResp), {
                  status: 200,
                  headers: { 'Content-Type': 'application/json', 'X-Cache': 'HIT' }
                });
              }
            }
          } catch (_) {}
        }

        // Deduplicate in-flight concurrent requests
        if (inFlightLocationRequests.has(cacheKey)) {
          try {
            const inFlightRes = await inFlightLocationRequests.get(cacheKey);
            return inFlightRes.clone();
          } catch (_) {}
        }

        const fetchPromise = (async () => {
          try {
            const res = await originalFetch(`${BACKEND_URL}${pathname}${search}`, {
              ...init,
              method: 'GET',
              headers
            });
            if (res.ok) {
              try {
                const clone = res.clone();
                const json = await clone.json();
                if (json && json.success) {
                  apiLocationCache.set(cacheKey, json);
                  if (pathname === '/api/v1/states' && Array.isArray(json.data)) {
                    sessionStorage.setItem('village_api_cache_states', JSON.stringify(json.data));
                  }
                }
              } catch (_) {}
            }
            return res;
          } finally {
            inFlightLocationRequests.delete(cacheKey);
          }
        })();

        inFlightLocationRequests.set(cacheKey, fetchPromise);
        return fetchPromise;
      }

      return originalFetch(`${BACKEND_URL}${pathname}${search}`, {
        ...init,
        method,
        headers,
        body: rawBody
      });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. CLIENT AUTH & PORTAL ADAPTATIONS (/api/clients/...)
    // ──────────────────────────────────────────────────────────────────────────

    // POST /api/clients/keys -> Bridge to backend's PUT /api/clients/:id/reset
    if (pathname === '/api/clients/keys' && method === 'POST') {
      try {
        const clientEmail = (parsedBody && parsedBody.email) || localStorage.getItem('villageApiUserEmail');
        const keyName = (parsedBody && parsedBody.name) || 'Production Key';

        // 1. Look up client ID
        let clientId = null;
        if (clientEmail) {
          const usageRes = await originalFetch(`${BACKEND_URL}/api/clients/usage/${encodeURIComponent(clientEmail)}`);
          if (usageRes.ok) {
            const usageData = await usageRes.json();
            if (usageData?.data?.id) clientId = usageData.data.id;
          }
        }

        if (clientId) {
          // Reset/generate a real key for this client
          const resetRes = await originalFetch(`${BACKEND_URL}/api/clients/${clientId}/reset`, { method: 'PUT' });
          const resetData = await resetRes.json();

          if (resetRes.ok && resetData.success) {
            const rawKey = resetData.data.apiKey;
            const rawSecret = resetData.data.apiSecret;
            const masked = rawKey.length > 12
              ? rawKey.substring(0, 8) + '****************' + rawKey.substring(rawKey.length - 4)
              : rawKey;

            return new Response(JSON.stringify({
              success: true,
              data: {
                key: {
                  id: `key-${Date.now()}`,
                  name: keyName,
                  key: masked,
                  fullKey: rawKey,
                  status: 'Active',
                  created: new Date().toLocaleDateString(),
                  lastUsed: 'Never'
                },
                secret: rawSecret
              }
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          } else {
            return resetRes;
          }
        }

        return new Response(JSON.stringify({
          success: false,
          message: "Client workspace not found. Please log in first."
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('Real API key generation bridge error:', err);
      }
    }

    // DELETE or PUT /api/clients/keys/:keyId/revoke
    const keyRevokeMatch = pathname.match(/^\/api\/clients\/keys\/([^/]+)(\/revoke)?$/);
    if (keyRevokeMatch && (method === 'DELETE' || method === 'PUT')) {
      const keyId = keyRevokeMatch[1];
      return originalFetch(`${BACKEND_URL}/api/clients/keys/${keyId}/revoke`, {
        method: 'PUT',
        headers
      });
    }

    // POST /api/clients/register
    if ((pathname === '/api/clients/register' || pathname === '/api/clients/auth/register') && method === 'POST') {
      headers.set('Content-Type', 'application/json');
      return originalFetch(`${BACKEND_URL}/api/clients/register`, {
        method: 'POST',
        headers,
        body: rawBody
      });
    }

    // POST /api/clients/auth/login alias
    if (pathname === '/api/clients/auth/login' && method === 'POST') {
      return originalFetch(`${BACKEND_URL}/api/clients/login`, {
        method: 'POST',
        headers,
        body: rawBody
      });
    }

    // PUT /api/clients/profile alias
    if (pathname === '/api/clients/profile' && (method === 'PUT' || method === 'POST')) {
      const email = parsedBody?.currentEmail || parsedBody?.email || localStorage.getItem('villageApiUserEmail');
      let clientId = null;
      if (email) {
        try {
          const usageRes = await originalFetch(`${BACKEND_URL}/api/clients/usage/${encodeURIComponent(email)}`);
          if (usageRes.ok) {
            const usageData = await usageRes.json();
            clientId = usageData?.data?.id;
          }
        } catch (_) {}
      }

      if (clientId) {
        return originalFetch(`${BACKEND_URL}/api/clients/${clientId}/profile`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            company: parsedBody?.company,
            email: parsedBody?.email
          })
        });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. ADMIN CONSOLE ADAPTATIONS (/api/admin/...)
    // ──────────────────────────────────────────────────────────────────────────

    // Attach Admin JWT Token if available in localStorage
    if (pathname.startsWith('/api/admin/') || pathname === '/api/v1/logs') {
      const currentAuth = headers.get('authorization');
      if (!currentAuth) {
        const token = localStorage.getItem('villageAdminToken');
        if (token && token !== 'admin_demo_token_active') {
          headers.set('authorization', `Bearer ${token}`);
        }
      }
    }

    // GET /api/admin/overview -> Backend's /api/admin/analytics/overview
    if (pathname === '/api/admin/overview' || pathname === '/api/admin/stats') {
      return originalFetch(`${BACKEND_URL}/api/admin/analytics/overview`, {
        method: 'GET',
        headers
      });
    }

    // GET /api/admin/clients -> Backend's /api/clients/
    if (pathname === '/api/admin/clients') {
      return originalFetch(`${BACKEND_URL}/api/clients/`, {
        method: 'GET',
        headers
      });
    }

    // POST /api/admin/logs/purge -> Backend's DELETE /api/admin/logs/purge
    if (pathname === '/api/admin/logs/purge') {
      return originalFetch(`${BACKEND_URL}/api/admin/logs/purge`, {
        method: 'DELETE',
        headers
      });
    }

    // PATCH /api/admin/leads/:id or PUT /api/admin/leads/:id
    const leadMatch = pathname.match(/^\/api\/admin\/leads\/([^/]+)$/);
    if (leadMatch && (method === 'PATCH' || method === 'PUT')) {
      const leadId = leadMatch[1];
      return originalFetch(`${BACKEND_URL}/api/admin/leads/${leadId}/status`, {
        method: 'PUT',
        headers,
        body: rawBody
      });
    }

    // PATCH /api/admin/clients/:id
    const clientStatusMatch = pathname.match(/^\/api\/admin\/clients\/([^/]+)$/);
    if (clientStatusMatch && (method === 'PATCH' || method === 'PUT')) {
      const clientId = clientStatusMatch[1];
      const targetStatus = parsedBody?.status;
      if (targetStatus === 'Suspended' || targetStatus === 'SUSPENDED') {
        return originalFetch(`${BACKEND_URL}/api/clients/${clientId}/revoke`, { method: 'PUT', headers });
      }
      if (targetStatus === 'Active' || targetStatus === 'ACTIVE') {
        return originalFetch(`${BACKEND_URL}/api/clients/${clientId}/reactivate`, { method: 'PUT', headers });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. STRIPE BILLING & DIRECT PASSTHROUGH TO REAL BACKEND
    // ──────────────────────────────────────────────────────────────────────────
    const targetUrl = `${BACKEND_URL}${pathname}${search}`;

    try {
      return await originalFetch(targetUrl, {
        ...init,
        method,
        headers,
        body: (method === 'GET' || method === 'HEAD') ? undefined : rawBody
      });
    } catch (networkError) {
      console.error(`[VillageAPI] Connection error to backend (${targetUrl}):`, networkError);
      return new Response(JSON.stringify({
        success: false,
        errorCode: 'NETWORK_ERROR',
        message: `Failed to connect to backend server at ${BACKEND_URL}. Ensure the backend is running.`
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  };

  try {
    Object.defineProperty(window, 'fetch', {
      value: customFetch,
      writable: true,
      configurable: true,
      enumerable: true
    });
  } catch (e1) {
    try {
      window.fetch = customFetch;
    } catch (e2) {
      console.warn('window.fetch proxy configuration note:', e2);
    }
  }
}

// ────────────────────────────────────────────────────────────────────────────
// EXPLICIT REAL API METHODS FOR DIRECT INVOCATION
// ────────────────────────────────────────────────────────────────────────────

// 1. Locations
export async function getStates() {
  const res = await fetch(`${BACKEND_URL}/api/v1/states`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

export async function getDistricts(stateCode) {
  const res = await fetch(`${BACKEND_URL}/api/v1/states/${stateCode}/districts`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

export async function getSubdistricts(districtCode) {
  const res = await fetch(`${BACKEND_URL}/api/v1/districts/${districtCode}/subdistricts`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

export async function getVillages(subdistrictCode, page = 1, limit = 200) {
  const res = await fetch(`${BACKEND_URL}/api/v1/subdistricts/${subdistrictCode}/villages?page=${page}&limit=${limit}`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

export async function searchVillages(q, state = '', district = '', subDistrict = '') {
  const params = new URLSearchParams({ q });
  if (state) params.set('state', state);
  if (district) params.set('district', district);
  if (subDistrict) params.set('subDistrict', subDistrict);

  const res = await fetch(`${BACKEND_URL}/api/v1/search?${params.toString()}`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

export async function autocompleteVillages(q, hierarchyLevel = 'village') {
  const res = await fetch(`${BACKEND_URL}/api/v1/autocomplete?q=${encodeURIComponent(q)}&hierarchyLevel=${hierarchyLevel}`, {
    headers: { 'X-API-Key': DEFAULT_API_KEY }
  });
  return res.json();
}

// 2. Public Contact
export async function submitContact(contactData) {
  const res = await fetch(`${BACKEND_URL}/api/public/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(contactData)
  });
  return res.json();
}

// 3. Client Auth & Keys
export async function loginClient(email, password) {
  const res = await fetch(`${BACKEND_URL}/api/clients/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return res.json();
}

export async function registerClient(clientData) {
  const res = await fetch(`${BACKEND_URL}/api/clients/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clientData)
  });
  return res.json();
}

export async function getClientDashboard(email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/me/dashboard?email=${encodeURIComponent(email)}`);
  return res.json();
}

export async function getClientUsage(email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/usage/${encodeURIComponent(email)}`);
  return res.json();
}

export async function resetApiKey(clientId) {
  const res = await fetch(`${BACKEND_URL}/api/clients/${clientId}/reset`, { method: 'PUT' });
  return res.json();
}

export async function revokeApiKey(keyId) {
  const res = await fetch(`${BACKEND_URL}/api/clients/keys/${keyId}/revoke`, { method: 'PUT' });
  return res.json();
}

export async function updateClientProfile(clientId, data) {
  const res = await fetch(`${BACKEND_URL}/api/clients/${clientId}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

// 4. Stripe Billing
export async function createStripeCheckout(planId, email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/billing/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId, email })
  });
  return res.json();
}

export async function createStripePortal(email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/billing/portal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  return res.json();
}

// 5. 2FA
export async function generate2FA(email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/auth/2fa/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  return res.json();
}

export async function verify2FA(email, token) {
  const res = await fetch(`${BACKEND_URL}/api/clients/auth/2fa/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, token })
  });
  return res.json();
}

export async function disable2FA(email) {
  const res = await fetch(`${BACKEND_URL}/api/clients/auth/2fa/disable`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  return res.json();
}

// 6. Admin
export async function loginAdmin(email, password) {
  const res = await fetch(`${BACKEND_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return res.json();
}

export async function getAdminLogs(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function purgeAdminLogs(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/logs/purge`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function getAllClients() {
  const res = await fetch(`${BACKEND_URL}/api/clients/`);
  return res.json();
}

export async function revokeClientAccess(clientId) {
  const res = await fetch(`${BACKEND_URL}/api/clients/${clientId}/revoke`, { method: 'PUT' });
  return res.json();
}

export async function reactivateClientAccess(clientId) {
  const res = await fetch(`${BACKEND_URL}/api/clients/${clientId}/reactivate`, { method: 'PUT' });
  return res.json();
}

export async function getAdminOverview(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/analytics/overview`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function getAdminChartAnalytics(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/analytics/chart`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function getAdminStates(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/states`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function searchAdminVillages(query, subdistrictId = '', token) {
  let url = `${BACKEND_URL}/api/admin/villages/search?query=${encodeURIComponent(query)}`;
  if (subdistrictId) url += `&subdistrictId=${subdistrictId}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function createAdminVillage(villageData, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/villages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(villageData)
  });
  return res.json();
}

export async function updateAdminVillage(villageId, villageName, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/villages/${villageId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ village_name: villageName })
  });
  return res.json();
}

export async function deleteAdminVillage(villageId, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/villages/${villageId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function getAdminLeads(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/leads`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function updateLeadStatus(leadId, status, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/leads/${leadId}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  return res.json();
}

export async function getAdminSettings(token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/settings`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.json();
}

export async function updateAdminSettings(settings, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(settings)
  });
  return res.json();
}

export async function updateAdminCredentials(credentials, token) {
  const res = await fetch(`${BACKEND_URL}/api/admin/credentials`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(credentials)
  });
  return res.json();
}
