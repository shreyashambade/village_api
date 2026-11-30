import { useState, useEffect } from 'react';
import { 
  Play, 
  Code, 
  Check, 
  Copy, 
  Terminal, 
  Layers, 
  Globe2, 
  Key, 
  ArrowLeft,
  Loader2, 
  AlertCircle,
  Clock,
  Sparkles
} from 'lucide-react';

const API_ENDPOINTS = [
  { 
    id: "states", 
    name: "Get All States", 
    method: "GET", 
    path: "/api/v1/states", 
    description: "Retrieve complete administrative list of all 28 Indian States and Union Territories with census codes.",
    params: [] 
  },
  { 
    id: "districts", 
    name: "Get Districts by State", 
    method: "GET", 
    path: "/api/v1/states/:state_code/districts", 
    description: "Fetch all administrative districts within a given state by providing the official state census code.",
    params: [{ key: "state_code", type: "path", placeholder: "e.g., 2 (Himachal) or 27 (Maharashtra)", required: true }] 
  },
  { 
    id: "subdistricts", 
    name: "Get Sub-Districts / Tehsils", 
    method: "GET", 
    path: "/api/v1/districts/:district_code/subdistricts", 
    description: "Fetch all sub-districts (tehsils/taluks/blocks) under a specified district code.",
    params: [{ key: "district_code", type: "path", placeholder: "e.g., 23 (Chamba) or 499 (Pune)", required: true }] 
  },
  { 
    id: "villages", 
    name: "Get Villages by Sub-District", 
    method: "GET", 
    path: "/api/v1/subdistricts/:subdistrict_code/villages", 
    description: "Paginated list of all verified villages and census wards located in a specific sub-district.",
    params: [
      { key: "subdistrict_code", type: "path", placeholder: "e.g., 83 (Pangi)", required: true },
      { key: "page", type: "query", placeholder: "1 (Optional)" },
      { key: "limit", type: "query", placeholder: "50 (Optional, max 200)" }
    ] 
  },
  { 
    id: "search", 
    name: "Search Villages (Query)", 
    method: "GET", 
    path: "/api/v1/search", 
    description: "Search villages across all states and districts by name or partial string match.",
    params: [
      { key: "q", type: "query", placeholder: "e.g., Luj or Shirur", required: true },
      { key: "state", type: "query", placeholder: "e.g., Himachal Pradesh (Optional)" }
    ] 
  },
  { 
    id: "autocomplete", 
    name: "Real-time Autocomplete", 
    method: "GET", 
    path: "/api/v1/autocomplete", 
    description: "High-speed autocomplete designed for live search inputs with hierarchical address assembly.",
    params: [
      { key: "q", type: "query", placeholder: "e.g., Dhar (min 2 chars)", required: true }
    ] 
  }
];

export default function ApiDocs({ onCloseDocs }) {
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_API_KEY || "ak_7527482f47e1e65a3a274ab9e22eba5f");
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [responseTime, setResponseTime] = useState(null);
  const [copied, setCopied] = useState(false);
  
  const [activeEndpointIdx, setActiveEndpointIdx] = useState(0);
  const [queryParams, setQueryParams] = useState({
    state_code: "2",
    district_code: "23",
    subdistrict_code: "83",
    q: "Dhar"
  });

  const activeEndpoint = API_ENDPOINTS[activeEndpointIdx];

  useEffect(() => {
    const fetchSavedKey = async () => {
      const savedEmail = localStorage.getItem("villageApiUserEmail");
      if (savedEmail) {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/me/dashboard?email=${encodeURIComponent(savedEmail)}`);
          const result = await res.json();
          if (result.success && result.data.keys?.length > 0) {
            const active = result.data.keys.find(k => k.status === 'Active');
            if (active?.fullKey) setApiKey(active.fullKey);
          }
        } catch (_) {}
      }
    };
    fetchSavedKey();
  }, []);

  const handleParamChange = (key, value) => {
    setQueryParams(prev => ({ ...prev, [key]: value }));
  };

  const handleTestApi = async () => {
    if (!apiKey) {
      setResponse({ error: "API Key is required. Please provide a valid X-API-Key." });
      setStatus(401);
      return;
    }

    setIsLoading(true);
    setResponse(null);
    setStatus(null);
    const startTime = performance.now();

    let url = `${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}${activeEndpoint.path}`;
    const queryParts = [];

    for (const p of activeEndpoint.params) {
      const val = queryParams[p.key];
      if (p.type === 'path') {
        if (!val) {
          setResponse({ error: `Missing required path parameter: :${p.key}` });
          setStatus(400);
          setIsLoading(false);
          return;
        }
        url = url.replace(`:${p.key}`, encodeURIComponent(val));
      } else if (val) {
        queryParts.push(`${p.key}=${encodeURIComponent(val)}`);
      }
    }

    if (queryParts.length > 0) {
      url += `?${queryParts.join('&')}`;
    }

    try {
      const res = await fetch(url, {
        method: activeEndpoint.method,
        headers: { "X-API-Key": apiKey }
      });
      const data = await res.json();
      const endTime = performance.now();
      setStatus(res.status);
      setResponseTime(Math.round(endTime - startTime));
      setResponse(data);
    } catch (err) {
      setStatus(500);
      setResponse({ error: "Network error. Failed to reach the API server." });
    } finally {
      setIsLoading(false);
    }
  };

  const copyResponseJson = () => {
    if (!response) return;
    navigator.clipboard.writeText(JSON.stringify(response, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* ── Sub-header Navigation Bar ──────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            API Documentation & Interactive Playground
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Explore REST v1 endpoints, configure query parameters, and execute live test requests.
          </p>
        </div>

        {onCloseDocs && (
          <button
            onClick={onCloseDocs}
            className="saas-btn-secondary text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Developer Portal</span>
          </button>
        )}
      </div>

      {/* ── Main Two-Column Layout ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Endpoints Index (Sidebar) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="saas-card p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-3 flex items-center justify-between">
              <span>Endpoints ({API_ENDPOINTS.length})</span>
              <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-mono font-bold">v1.0</span>
            </h2>

            <div className="space-y-1">
              {API_ENDPOINTS.map((ep, idx) => {
                const isSelected = activeEndpointIdx === idx;
                return (
                  <button
                    key={ep.id}
                    onClick={() => {
                      setActiveEndpointIdx(idx);
                      setResponse(null);
                      setStatus(null);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-[var(--primary-subtle)] border border-[var(--primary-border)] text-[var(--primary)] font-semibold shadow-sm"
                        : "hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] border border-transparent"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{ep.name}</p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">{ep.path}</p>
                    </div>
                    <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      {ep.method}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Authentication Card */}
          <div className="saas-card p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <Key className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Authentication Header</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              All requests require a valid <code className="font-mono text-[var(--primary)]">X-API-Key</code> header.
            </p>
            <input
              type="text"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="pk_live_..."
              className="saas-input font-mono text-xs"
            />
          </div>
        </div>

        {/* Right Column: Interactive Request & Response Playground */}
        <div className="lg:col-span-8 space-y-5">
          
          {/* 1. Request Configuration Card */}
          <div className="saas-card p-5 sm:p-6 space-y-4">
            
            {/* Endpoint Header Bar */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {activeEndpoint.method}
                </span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono">
                  {activeEndpoint.path}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {activeEndpoint.description}
              </p>
            </div>

            {/* Parameters Table */}
            {activeEndpoint.params.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Parameters
                </h3>

                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                  {activeEndpoint.params.map(p => (
                    <div key={p.key} className="p-3 bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 sm:w-1/3">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">{p.key}</span>
                        <span className="text-[10px] text-[var(--text-muted)] ml-1.5 uppercase font-medium">({p.type})</span>
                        {p.required && <span className="text-rose-500 font-bold ml-1">*</span>}
                      </div>

                      <div className="sm:w-2/3">
                        <input
                          type="text"
                          value={queryParams[p.key] || ""}
                          onChange={e => handleParamChange(p.key, e.target.value)}
                          placeholder={p.placeholder}
                          className="saas-input text-xs py-1.5 px-3"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Execute Button */}
            <div className="pt-2">
              <button
                onClick={handleTestApi}
                disabled={isLoading}
                className="w-full sm:w-auto saas-btn-primary flex items-center justify-center gap-2 text-xs font-semibold disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Executing Request...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Send Live Request</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. Response Card */}
          <div className="saas-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Response
                </span>
                {status && (
                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                    status >= 200 && status < 300 
                      ? "bg-emerald-100 text-emerald-800" 
                      : "bg-rose-100 text-rose-800"
                  }`}>
                    {status} {status === 200 ? "OK" : status === 201 ? "CREATED" : "ERROR"}
                  </span>
                )}
                {responseTime !== null && (
                  <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {responseTime}ms
                  </span>
                )}
              </div>

              {response && (
                <button
                  type="button"
                  onClick={copyResponseJson}
                  className="text-xs font-medium px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] transition-colors flex items-center gap-1"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Response Viewer */}
            {response ? (
              <pre className="text-xs font-mono text-[var(--code-text)] bg-[var(--code-bg)] p-4 rounded-lg overflow-x-auto leading-relaxed max-h-96 border border-slate-800">
                {JSON.stringify(response, null, 2)}
              </pre>
            ) : (
              <div className="py-8 text-center space-y-1">
                <Terminal className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">
                  Click <strong className="text-[var(--text-primary)]">Send Live Request</strong> above to test this endpoint and inspect the live JSON payload.
                </p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}