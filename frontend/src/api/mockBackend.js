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
const locationHierarchyStore = {
  states: null,
  districts: {},
  subdistricts: {},
  villages: {}
};

let rawFetchRef = null;

function getSessionStorageKey(pathname, search = '') {
  if (pathname === '/api/v1/states') {
    return 'village_api_cache_states';
  }
  const districtMatch = pathname.match(/^\/api\/v1\/states\/([^/]+)\/districts$/);
  if (districtMatch) {
    return `village_api_cache_districts_${districtMatch[1]}`;
  }
  const subdistrictMatch = pathname.match(/^\/api\/v1\/districts\/([^/]+)\/subdistricts$/);
  if (subdistrictMatch) {
    return `village_api_cache_subdistricts_${subdistrictMatch[1]}`;
  }
  const villageMatch = pathname.match(/^\/api\/v1\/subdistricts\/([^/]+)\/villages$/);
  if (villageMatch) {
    const params = new URLSearchParams(search);
    const page = params.get('page') || '1';
    const limit = params.get('limit') || '100';
    return `village_api_cache_villages_${villageMatch[1]}_p${page}_l${limit}`;
  }
  return null;
}

function updateHierarchyStore(pathname, search, data) {
  if (!Array.isArray(data)) return;
  if (pathname === '/api/v1/states') {
    locationHierarchyStore.states = data;
    return;
  }
  const districtMatch = pathname.match(/^\/api\/v1\/states\/([^/]+)\/districts$/);
  if (districtMatch) {
    locationHierarchyStore.districts[districtMatch[1]] = data;
    return;
  }
  const subdistrictMatch = pathname.match(/^\/api\/v1\/districts\/([^/]+)\/subdistricts$/);
  if (subdistrictMatch) {
    locationHierarchyStore.subdistricts[subdistrictMatch[1]] = data;
    return;
  }
  const villageMatch = pathname.match(/^\/api\/v1\/subdistricts\/([^/]+)\/villages$/);
  if (villageMatch) {
    const params = new URLSearchParams(search);
    const page = params.get('page') || '1';
    const limit = params.get('limit') || '100';
    locationHierarchyStore.villages[`${villageMatch[1]}_p${page}_l${limit}`] = data;
  }
}

export function getCachedLocationPayload(pathname, search = '') {
  const cacheKey = `${pathname}${search}`;
  if (apiLocationCache.has(cacheKey)) {
    return apiLocationCache.get(cacheKey);
  }

  const storageKey = getSessionStorageKey(pathname, search);
  if (storageKey && typeof sessionStorage !== 'undefined') {
    try {
      const rawStored = sessionStorage.getItem(storageKey);
      if (rawStored) {
        const parsed = JSON.parse(rawStored);
        const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.data) ? parsed.data : null);
        if (list && list.length > 0) {
          const payload = Array.isArray(parsed)
            ? { success: true, count: list.length, data: list }
            : parsed;
          apiLocationCache.set(cacheKey, payload);
          updateHierarchyStore(pathname, search, list);
          return payload;
        }
      }
    } catch (_) {}
  }

  return null;
}

function setCachedLocationPayload(pathname, search, json) {
  if (!json || !json.success) return;
  const cacheKey = `${pathname}${search}`;
  apiLocationCache.set(cacheKey, json);

  if (Array.isArray(json.data) && json.data.length > 0) {
    updateHierarchyStore(pathname, search, json.data);
    const storageKey = getSessionStorageKey(pathname, search);
    if (storageKey && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(json.data));
      } catch (_) {}
    }
  }
}

function invalidateVillageCaches() {
  for (const key of apiLocationCache.keys()) {
    if (key.includes('/villages') || key.startsWith('/api/v1/search') || key.startsWith('/api/v1/autocomplete')) {
      apiLocationCache.delete(key);
    }
  }
  locationHierarchyStore.villages = {};
  if (typeof sessionStorage !== 'undefined') {
    try {
      const keysToRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('village_api_cache_villages_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch (_) {}
  }
}

async function fetchLocationJson(pathname, search = '', customHeaders = {}, init = {}) {
  const cachedPayload = getCachedLocationPayload(pathname, search);
  if (cachedPayload) {
    return { ok: true, status: 200, json: cachedPayload, fromCache: true };
  }

  const cacheKey = `${pathname}${search}`;
  if (inFlightLocationRequests.has(cacheKey)) {
    return inFlightLocationRequests.get(cacheKey);
  }

  const headers = new Headers(customHeaders);
  const currentApiKey = headers.get('x-api-key');
  if (!currentApiKey || currentApiKey === 'pk_live_default') {
    headers.set('x-api-key', DEFAULT_API_KEY);
  }

  const fetcher = rawFetchRef || (typeof window !== 'undefined' && window.fetch ? window.fetch.bind(window) : fetch);

  const requestPromise = (async () => {
    try {
      const res = await fetcher(`${BACKEND_URL}${pathname}${search}`, {
        ...init,
        method: 'GET',
        headers
      });
      const json = await res.json();
      if (res.ok && json && json.success) {
        setCachedLocationPayload(pathname, search, json);
      }
      return { ok: res.ok, status: res.status, json, fromCache: false };
    } finally {
      inFlightLocationRequests.delete(cacheKey);
    }
  })();

  inFlightLocationRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

/**
 * Global Fetch Interceptor / Proxy
 * Transparently forwards all frontend /api/* requests to the real backend server.
 */
export function setupMockBackend() {
  if (typeof window === 'undefined' || !window.fetch) return;
  const originalFetch = window.fetch.bind(window);
  rawFetchRef = originalFetch;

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
        try {
          const result = await fetchLocationJson(pathname, search, headers, init);
          return new Response(JSON.stringify(result.json), {
            status: result.status,
            headers: {
              'Content-Type': 'application/json',
              'X-Cache': result.fromCache ? 'HIT' : 'MISS'
            }
          });
        } catch (networkError) {
          console.error(`[VillageAPI] Location fetch error (${pathname}${search}):`, networkError);
          return new Response(JSON.stringify({
            success: false,
            errorCode: 'NETWORK_ERROR',
            message: `Failed to connect to backend server at ${BACKEND_URL}.`
          }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        }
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
      const passthroughRes = await originalFetch(targetUrl, {
        ...init,
        method,
        headers,
        body: (method === 'GET' || method === 'HEAD') ? undefined : rawBody
      });
      if (passthroughRes.ok && pathname.startsWith('/api/admin/villages') && method !== 'GET') {
        invalidateVillageCaches();
      }
      return passthroughRes;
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

// 1. Locations (Centralized Shared Cache + In-Flight Deduplication)
export function getCachedStates() {
  if (locationHierarchyStore.states) return locationHierarchyStore.states;
  return getCachedLocationPayload('/api/v1/states')?.data || null;
}

export function getCachedDistricts(stateCode) {
  if (!stateCode) return null;
  const code = String(stateCode);
  if (locationHierarchyStore.districts[code]) return locationHierarchyStore.districts[code];
  return getCachedLocationPayload(`/api/v1/states/${encodeURIComponent(code)}/districts`)?.data || null;
}

export function getCachedSubdistricts(districtCode) {
  if (!districtCode) return null;
  const code = String(districtCode);
  if (locationHierarchyStore.subdistricts[code]) return locationHierarchyStore.subdistricts[code];
  return getCachedLocationPayload(`/api/v1/districts/${encodeURIComponent(code)}/subdistricts`)?.data || null;
}

export function getCachedVillages(subdistrictCode, page = 1, limit = 200) {
  if (!subdistrictCode) return null;
  const code = String(subdistrictCode);
  const storeKey = `${code}_p${page}_l${limit}`;
  if (locationHierarchyStore.villages[storeKey]) return locationHierarchyStore.villages[storeKey];
  return getCachedLocationPayload(`/api/v1/subdistricts/${encodeURIComponent(code)}/villages`, `?page=${page}&limit=${limit}`)?.data || null;
}

export async function getStates() {
  const { json } = await fetchLocationJson('/api/v1/states', '', { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export async function getDistricts(stateCode) {
  if (!stateCode) return { success: true, data: [] };
  const { json } = await fetchLocationJson(`/api/v1/states/${encodeURIComponent(stateCode)}/districts`, '', { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export async function getSubdistricts(districtCode) {
  if (!districtCode) return { success: true, data: [] };
  const { json } = await fetchLocationJson(`/api/v1/districts/${encodeURIComponent(districtCode)}/subdistricts`, '', { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export async function getVillages(subdistrictCode, page = 1, limit = 200) {
  if (!subdistrictCode) return { success: true, data: [] };
  const { json } = await fetchLocationJson(`/api/v1/subdistricts/${encodeURIComponent(subdistrictCode)}/villages`, `?page=${page}&limit=${limit}`, { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export async function searchVillages(q, state = '', district = '', subDistrict = '') {
  const params = new URLSearchParams({ q });
  if (state) params.set('state', state);
  if (district) params.set('district', district);
  if (subDistrict) params.set('subDistrict', subDistrict);

  const { json } = await fetchLocationJson('/api/v1/search', `?${params.toString()}`, { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export async function autocompleteVillages(q, hierarchyLevel = 'village') {
  const query = q ? q.trim() : '';
  if (query.length < 2) return { success: true, data: [] };
  const { json } = await fetchLocationJson('/api/v1/autocomplete', `?q=${encodeURIComponent(query)}&hierarchyLevel=${encodeURIComponent(hierarchyLevel)}`, { 'X-API-Key': DEFAULT_API_KEY });
  return json;
}

export { invalidateVillageCaches };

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
