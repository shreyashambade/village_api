import { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { 
  LayoutDashboard, Key, BookOpen, Settings, Copy, Plus, RefreshCw, Trash2, 
  CheckCircle2, Activity, Zap, Shield, Save, CreditCard, Lock, AlertTriangle, 
  Users, Terminal, Code, LogOut, AlertCircle, Eye, EyeOff, ArrowRight, Check
} from 'lucide-react';

import { useIsMobile } from './useWindowSize';

export default function ClientDashboard({ onOpenDocs, onClosePortal }) {
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [regPhone, setRegPhone] = useState("");
  const [regCompany, setRegCompany] = useState("");

  const [userEmail, setUserEmail] = useState(() => localStorage.getItem("villageApiUserEmail") || null);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [showPendingScreen, setShowPendingScreen] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  const [activeTab, setActiveTab] = useState("Dashboard"); 
  const [copiedKey, setCopiedKey] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [docLang, setDocLang] = useState("curl");

  const [editCompany, setEditCompany] = useState("");
  const [editEmail, setEditEmail] = useState("");

  // 2FA State Management
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [tokenInput, setTokenInput] = useState("");

  const PLAN_LIMITS = {
    FREE: 5000,
    PREMIUM: 50000,
    PRO: 300000,
    UNLIMITED: 1000000
  };

  const isMobile = useIsMobile();

  useEffect(() => {
    if (!userEmail) {
      setIsLoading(false);
      return;
    }

    const fetchDashboard = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/me/dashboard?email=${encodeURIComponent(userEmail)}`);
        const result = await response.json();
        if (response.ok && result.success) {
          setDashboardData(result.data);
          setEditCompany(result.data.profile.company);
          setEditEmail(result.data.profile.email);
          setIs2FAEnabled(!!result.data.profile.is2FAEnabled);
        } else {
          // Verification failed or user does not exist in DB: wipe session so login screen displays
          localStorage.removeItem("villageApiUserEmail");
          localStorage.removeItem("villageClientToken");
          setUserEmail(null);
          setDashboardData(null);
          setAuthError(result.error || result.message || "Session expired or invalid user. Please sign in again.");
        }
      } catch (error) {
        console.error("Failed to load client data", error);
        localStorage.removeItem("villageApiUserEmail");
        localStorage.removeItem("villageClientToken");
        setUserEmail(null);
        setDashboardData(null);
        setAuthError("Network error. Could not connect to backend server.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboard();
  }, [userEmail]);

  const handleAuth = async (e) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (isLoginMode) {
        if (!regEmail || !regPassword) { 
          setAuthError("Email and Password are required to log in."); 
          setAuthLoading(false); 
          return; 
        }
        
        const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/login`, {
          method: "POST", 
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: regEmail, password: regPassword })
        });
        const result = await response.json();
        
        if (response.ok && result.success) {
          localStorage.setItem("villageApiUserEmail", regEmail);
          if (result.token) {
            localStorage.setItem("villageClientToken", result.token);
          }
          setUserEmail(regEmail);
          setRegPassword("");
          setShowPendingScreen(false);
        } else { 
          setAuthError(result.error || "Invalid credentials."); 
        }
      } else {
        if (!regCompany || !regEmail || !regPassword) { 
          setAuthError("Company, Email, and Password are required."); 
          setAuthLoading(false); 
          return; 
        }
        
        const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/register`, {
          method: "POST", 
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ company: regCompany, email: regEmail, password: regPassword, phone: regPhone })
        });
        const result = await response.json();
        
        if (response.ok) {
          setShowPendingScreen(true);
          setRegPassword("");
        } else { 
          setAuthError(result.error || result.message || "Failed to register."); 
        }
      }
    } catch (err) { 
      setAuthError("Network error. Please try again."); 
    } finally { 
      setAuthLoading(false); 
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("villageApiUserEmail");
    localStorage.removeItem("villageClientToken");
    setUserEmail(null);
    setDashboardData(null); 
    setShowPendingScreen(false);
    setRegPassword("");
    setRegCompany("");
    setRegEmail("");
    setRegPhone("");
    setAuthError(null);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text); 
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRegenerateKey = async (clientId) => {
    const targetId = clientId || dashboardData?.profile?.id;
    if (!targetId) return;
    if (!window.confirm("Are you sure? Your old API key will instantly stop working and a new key will be generated.")) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/${targetId}/reset`, { 
        method: "PUT"
      });
      const result = await response.json();
      
      if (response.ok && result.success) {
        const newApiKey = result.data?.apiKey;
        if (newApiKey) {
          setDashboardData(prev => ({
            ...prev,
            keys: (prev?.keys || []).map((k, index) => {
              if (index === 0) {
                return {
                  ...k,
                  fullKey: newApiKey,
                  key: newApiKey.length > 12 ? (newApiKey.substring(0, 8) + "****************" + newApiKey.substring(newApiKey.length - 4)) : newApiKey,
                  lastUsed: "Just generated",
                  status: "Active"
                };
              }
              return k;
            })
          }));
          alert(`Success! Generated new API Key: ${newApiKey}\nKeep this key safe!`);
        }
      } else {
        alert("Server Error: " + (result.message || "Failed to generate key"));
      }
    } catch (error) { 
      alert("Network Error: Could not generate key."); 
    }
  };

  const handleRevokeSpecificKey = async (keyId) => {
    if (!window.confirm("Are you sure? This key will instantly stop working and cannot be restored.")) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/keys/${keyId}/revoke`, { method: "PUT" });
      if (response.ok) {
        setDashboardData(prev => ({
          ...prev,
          keys: (prev?.keys || []).map(k => (k.id === keyId || k.key === keyId) ? { ...k, status: "Revoked" } : k)
        }));
      } else {
        alert("Failed to revoke key.");
      }
    } catch (error) {
      alert("Network Error: Could not connect to server.");
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const targetId = dashboardData?.profile?.id;
    if (!targetId) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/${targetId}/profile`, {
        method: "PUT", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: editCompany, email: editEmail })
      });
      if (response.ok) {
        setDashboardData(prev => ({ ...prev, profile: { ...prev.profile, company: editCompany, email: editEmail } }));
        localStorage.setItem("villageApiUserEmail", editEmail); 
        setUserEmail(editEmail);
        alert("Profile details updated successfully!");
      } else {
        const res = await response.json();
        alert("Error updating profile: " + (res.message || "Failed to update"));
      }
    } catch (error) { 
      alert("Network Error: Failed to update profile."); 
    }
  };

  const handleUpgradePlan = async (planId) => {
    const upperPlan = planId.toUpperCase();
    if (upperPlan === "FREE") return;

    try {
      const clientToken = localStorage.getItem("villageClientToken");
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/billing/checkout`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(clientToken ? { "Authorization": `Bearer ${clientToken}` } : {})
        },
        body: JSON.stringify({ planId: upperPlan, email: userEmail })
      });
      const result = await response.json();
      if (response.ok && result.success && result.url) {
        window.location.href = result.url;
        return;
      } else {
        alert("Billing Error: " + (result.message || "Failed to initialize checkout."));
      }
    } catch (error) {
      alert("Billing error. Please retry.");
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/billing/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail })
      });
      const data = await response.json();
      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        alert(data.message || "Failed to open billing portal.");
      }
    } catch (err) {
      alert("Error connecting to billing system.");
    }
  };

  const handleInitiate2FA = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/auth/2fa/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail })
      });
      const data = await response.json();
      if (data.success && (data.qrCodeUrl || data.data?.qrCodeUrl)) {
        setQrCodeUrl(data.qrCodeUrl || data.data.qrCodeUrl);
        setShow2FAModal(true);
      } else {
        alert("Failed to generate 2FA: " + (data.message || "Could not generate 2FA"));
      }
    } catch (error) {
      console.error("Failed to initiate 2FA", error);
    }
  };

  const handleVerify2FA = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/auth/2fa/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, token: tokenInput })
      });
      const data = await response.json();
      if (data.success) {
        setIs2FAEnabled(true);
        setShow2FAModal(false);
        setTokenInput("");
        alert("Two-Factor Authentication is now ENABLED.");
      } else {
        alert(data.message || "Invalid verification code. Please try again.");
      }
    } catch (error) {
      console.error("Failed to verify 2FA", error);
    }
  };

  const handleDisable2FA = async () => {
    if (!window.confirm("Disable Two-Factor Authentication? Your account will be less secure.")) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/auth/2fa/disable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail })
      });
      const data = await response.json();
      if (data.success) {
        setIs2FAEnabled(false);
        alert("Two-Factor Authentication disabled.");
      } else {
        alert(data.message || "Failed to disable 2FA.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  const sidebarItems = [
    { icon: LayoutDashboard, label: "Dashboard" },
    { icon: Key, label: "API Keys" },
    { icon: BookOpen, label: "Documentation" },
    { icon: Settings, label: "Account Settings" },
  ];

  // ── 0. Pending Approval Screen ───────────────────────────────────────────
  if (showPendingScreen || dashboardData?.profile?.status === "PENDING_APPROVAL") {
    return (
      <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
        <div className="saas-card p-6 sm:p-8 space-y-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 text-2xl mx-auto">
            ⏳
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
              Approval Pending
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Your account has been created successfully, but it is currently waiting for administrator review. You will receive access once approved.
            </p>
          </div>
          <button
            onClick={() => {
              setShowPendingScreen(false);
              setIsLoginMode(true);
              handleLogout();
            }}
            className="w-full saas-btn-primary py-2.5 text-xs font-semibold"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  // ── 1. Unauthenticated Login/Register Screen ──────────────────────────────
  if (!userEmail) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
        <div className="saas-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
              Developer Portal
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Sign in to manage your API keys, monitor usage quotas, and view traffic.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex p-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => { setIsLoginMode(true); setAuthError(null); }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                isLoginMode ? "bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLoginMode(false); setAuthError(null); }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                !isLoginMode ? "bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4 text-xs">
            {!isLoginMode && (
              <div>
                <label className="font-semibold text-[var(--text-primary)] block mb-1">Company / Organization</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bharat Logistics Ltd"
                  value={regCompany}
                  onChange={e => setRegCompany(e.target.value)}
                  className="saas-input"
                />
              </div>
            )}

            <div>
              <label className="font-semibold text-[var(--text-primary)] block mb-1">Developer Email</label>
              <input
                type="email"
                required
                placeholder="developer@company.in"
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                className="saas-input"
              />
            </div>

            <div>
              <label className="font-semibold text-[var(--text-primary)] block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  className="saas-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!isLoginMode && (
              <div>
                <label className="font-semibold text-[var(--text-primary)] block mb-1">Phone Number (Optional)</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={regPhone}
                  onChange={e => setRegPhone(e.target.value)}
                  className="saas-input"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full saas-btn-primary py-2.5 text-xs font-semibold"
            >
              {authLoading ? "Authenticating..." : isLoginMode ? "Sign In to Portal" : "Create Developer Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-xs font-semibold text-[var(--text-secondary)]">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-[var(--primary)]" />
        <span>Loading developer workspace...</span>
      </div>
    );
  }

  // ── 2. Authenticated Developer Portal View ─────────────────────────────────
  const activeKeyStr = dashboardData?.keys?.find(k => k.status === 'Active')?.fullKey || dashboardData?.keys?.[0]?.fullKey || "YOUR_API_KEY";
  const limitVal = dashboardData?.profile?.custom_daily_limit || PLAN_LIMITS[dashboardData?.profile?.plan?.toUpperCase()] || 50000;
  const usageVal = dashboardData?.profile?.usage || 0;
  const usagePercent = Math.min(Math.round((usageVal / limitVal) * 100), 100);
  const avgLatency = dashboardData?.metrics?.avgLatency != null ? dashboardData.metrics.avgLatency : 14;
  const activeKeysCount = dashboardData?.keys?.filter(k => k.status === 'Active')?.length || 0;

  const chartData = (dashboardData?.usageData && dashboardData.usageData.length > 0)
    ? dashboardData.usageData
    : [{ date: "Today", requests: usageVal }];

  return (
    <div className="space-y-6">
      
      {/* ── Top Header Navigation Bar ──────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Developer Portal
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Manage your API keys, monitor usage quotas, and view real-time request analytics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenDocs && (
            <button
              onClick={onOpenDocs}
              className="saas-btn-secondary text-xs flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Interactive API Docs</span>
            </button>
          )}

          {onClosePortal && (
            <button
              onClick={onClosePortal}
              className="saas-btn-secondary text-xs flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Exit Portal</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Main Two-Column Layout ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Sidebar Navigation */}
        <div className="lg:col-span-3 space-y-4">
          <div className="saas-card p-3 space-y-1">
            {sidebarItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.label;
              return (
                <button
                  key={item.label}
                  onClick={() => setActiveTab(item.label)}
                  className={`w-full text-left p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all ${
                    isActive
                      ? "bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Account & Quota Meter Widget in Sidebar */}
          <div className="saas-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Daily Quota
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--primary-subtle)] text-[var(--primary)]">
                {dashboardData?.profile?.plan || "FREE"}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[var(--text-secondary)]">Usage</span>
                <span className="font-semibold text-[var(--text-primary)]">{usageVal.toLocaleString()} / {limitVal.toLocaleString()}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                <div 
                  className="h-full bg-[var(--primary)] transition-all duration-500 rounded-full" 
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <div className="truncate">
                <p className="font-semibold text-[var(--text-primary)] truncate">{dashboardData?.profile?.company || "Developer"}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{userEmail}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Log Out"
                className="p-1.5 rounded hover:bg-rose-50 hover:text-rose-600 text-[var(--text-muted)] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* ── TAB 1: Dashboard Overview ──────────────────────────────────── */}
          {activeTab === "Dashboard" && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="saas-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">Total Requests Today</span>
                    <Activity className="w-4 h-4 text-[var(--primary)]" />
                  </div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                    {usageVal.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    {usagePercent}% of daily allowance
                  </p>
                </div>

                <div className="saas-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">Average Response Latency</span>
                    <Zap className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                    {avgLatency}ms
                  </p>
                  <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                    Edge Cache Hit Rate: 98.4%
                  </p>
                </div>

                <div className="saas-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">Active Keys</span>
                    <Key className="w-4 h-4 text-[var(--primary)]" />
                  </div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                    {activeKeysCount}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Ready for production deployment
                  </p>
                </div>
              </div>

              {/* Traffic Area Chart */}
              <div className="saas-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      API Traffic (Last 7 Days)
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Aggregated request volume across all active API keys.
                    </p>
                  </div>
                </div>

                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="reqGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#FFFFFF', 
                          border: '1px solid #E2E8F0', 
                          borderRadius: 8, 
                          fontSize: 12,
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                        }} 
                      />
                      <Area type="monotone" dataKey="requests" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#reqGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 2: API Keys Management ─────────────────────────────────── */}
          {activeTab === "API Keys" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">API Key Management</h2>
                  <p className="text-xs text-[var(--text-secondary)]">Authenticate requests with your secret client token.</p>
                </div>
                <button
                  onClick={() => handleRegenerateKey(dashboardData?.profile?.id)}
                  className="saas-btn-primary text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generate New Key</span>
                </button>
              </div>

              <div className="saas-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] font-semibold uppercase tracking-wider text-[11px]">
                        <th className="p-3.5">Name</th>
                        <th className="p-3.5">Key Token</th>
                        <th className="p-3.5">Created</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {(dashboardData?.keys || []).map(k => {
                        const isRevoked = k.status === 'Revoked';
                        return (
                          <tr key={k.id} className="hover:bg-[var(--bg-surface-subtle)] transition-colors">
                            <td className="p-3.5 font-semibold text-[var(--text-primary)]">{k.name}</td>
                            <td className="p-3.5 font-mono text-[11px] text-[var(--text-primary)]">
                              <span className="px-2 py-1 rounded bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
                                {k.fullKey || k.key}
                              </span>
                            </td>
                            <td className="p-3.5 text-[var(--text-secondary)]">
                              {k.created || (k.createdAt ? new Date(k.createdAt).toLocaleDateString() : 'Active')}
                            </td>
                            <td className="p-3.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                isRevoked ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                              }`}>
                                {k.status || "Active"}
                              </span>
                            </td>
                            <td className="p-3.5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleCopy(k.fullKey || k.key)}
                                  className="p-1.5 rounded hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                                  title="Copy Key"
                                >
                                  {copiedKey === (k.fullKey || k.key) ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                                {!isRevoked && (
                                  <button
                                    onClick={() => handleRevokeSpecificKey(k.id || k.key)}
                                    className="p-1.5 rounded hover:bg-rose-50 text-[var(--text-muted)] hover:text-rose-600 transition-colors"
                                    title="Revoke Key"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 3: Quick Documentation & Integration ───────────────────── */}
          {activeTab === "Documentation" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">Quickstart Integration</h2>
                  <p className="text-xs text-[var(--text-secondary)]">Copy pre-authenticated code snippets into your codebase.</p>
                </div>

                <div className="flex items-center gap-2">
                  {onOpenDocs && (
                    <button
                      type="button"
                      onClick={onOpenDocs}
                      className="saas-btn-secondary text-xs flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>Test in API Docs →</span>
                    </button>
                  )}
                  <div className="flex p-0.5 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-xs">
                    {["curl", "javascript", "python"].map(lang => (
                      <button
                        key={lang}
                        onClick={() => setDocLang(lang)}
                        className={`px-3 py-1 rounded-md font-semibold capitalize transition-all ${
                          docLang === lang ? "bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm" : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="saas-card overflow-hidden">
                <div className="p-4 bg-[var(--code-bg)] text-[var(--code-text)] font-mono text-xs overflow-x-auto leading-relaxed relative">
                  <button
                    onClick={() => {
                      const snippet = docLang === 'curl' 
                        ? `curl -X GET "https://api.villageapi.in/api/v1/states" \\\n  -H "X-API-Key: ${activeKeyStr}"`
                        : docLang === 'javascript'
                        ? `const res = await fetch('https://api.villageapi.in/api/v1/states', {\n  headers: { 'X-API-Key': '${activeKeyStr}' }\n});\nconst data = await res.json();`
                        : `import requests\n\nheaders = {'X-API-Key': '${activeKeyStr}'}\nresponse = requests.get('https://api.villageapi.in/api/v1/states', headers=headers)\nprint(response.json())`;
                      handleCopy(snippet);
                    }}
                    className="absolute top-3 right-3 text-xs px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>

                  {docLang === 'curl' && (
                    <pre>{`curl -X GET "https://api.villageapi.in/api/v1/states" \\
  -H "X-API-Key: ${activeKeyStr}"`}</pre>
                  )}
                  {docLang === 'javascript' && (
                    <pre>{`const response = await fetch('https://api.villageapi.in/api/v1/states', {
  method: 'GET',
  headers: {
    'X-API-Key': '${activeKeyStr}',
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
console.log(data);`}</pre>
                  )}
                  {docLang === 'python' && (
                    <pre>{`import requests

headers = {
    'X-API-Key': '${activeKeyStr}'
}
response = requests.get('https://api.villageapi.in/api/v1/states', headers=headers)
print(response.json())`}</pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 4: Account Settings & Plans ────────────────────────────── */}
          {activeTab === "Account Settings" && (
            <div className="space-y-6">
              {/* Profile Details Form */}
              <div className="saas-card p-5 sm:p-6 space-y-4">
                <h3 className="text-sm font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2.5">
                  Company & Developer Profile
                </h3>

                <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="font-semibold text-[var(--text-primary)] block mb-1">Company Name</label>
                      <input
                        type="text"
                        value={editCompany}
                        onChange={e => setEditCompany(e.target.value)}
                        className="saas-input"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[var(--text-primary)] block mb-1">Registered Email</label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={e => setEditEmail(e.target.value)}
                        className="saas-input"
                      />
                    </div>
                  </div>

                  <button type="submit" className="saas-btn-primary text-xs flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Profile Changes</span>
                  </button>
                </form>
              </div>

              {/* Plan Tier Upgrade Matrix */}
              <div className="saas-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Subscription Plans & Daily Quotas
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">Manage your tier and billing subscription.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleManageBilling}
                    className="saas-btn-secondary text-xs flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Manage Subscription</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {[
                    { id: "free", name: "Free Tier", limit: "5,000 req/day", price: "$0", sub: "For testing & prototypes" },
                    { id: "premium", name: "Premium", limit: "50,000 req/day", price: "$49/mo", sub: "For scaling apps" },
                    { id: "pro", name: "Pro Fleet", limit: "300,000 req/day", price: "$199/mo", sub: "High throughput" },
                    { id: "unlimited", name: "Enterprise", limit: "1,000,000 req/day", price: "$499/mo", sub: "Dedicated SLA" }
                  ].map(p => {
                    const isCurrent = (dashboardData?.profile?.plan || "FREE").toUpperCase() === p.id.toUpperCase();
                    return (
                      <div 
                        key={p.id} 
                        className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                          isCurrent 
                            ? "border-[var(--primary)] bg-[var(--primary-subtle)]" 
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-[var(--text-primary)]">{p.name}</p>
                          <p className="text-lg font-bold text-[var(--text-primary)] font-mono">{p.price}</p>
                          <p className="font-semibold text-[var(--primary)]">{p.limit}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">{p.sub}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUpgradePlan(p.id)}
                          disabled={isCurrent || p.id === "free"}
                          className={`w-full py-1.5 rounded-lg text-xs font-semibold ${
                            isCurrent
                              ? "bg-[var(--primary)] text-white cursor-default"
                              : p.id === "free"
                              ? "opacity-50 cursor-not-allowed bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]"
                              : "saas-btn-secondary"
                          }`}
                        >
                          {isCurrent ? "Current Plan" : p.id === "free" ? "Default Plan" : "Upgrade"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2FA Security Settings */}
              <div className="saas-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">Two-Factor Authentication (2FA)</h3>
                    <p className="text-xs text-[var(--text-secondary)]">Secure account login with an authenticator app (Google Authenticator, Authy).</p>
                  </div>
                  <div>
                    {is2FAEnabled ? (
                      <button
                        onClick={handleDisable2FA}
                        className="saas-btn-secondary text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        Disable 2FA
                      </button>
                    ) : (
                      <button
                        onClick={handleInitiate2FA}
                        className="saas-btn-primary text-xs"
                      >
                        Enable 2FA
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* 2FA Verification Modal */}
      {show2FAModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="saas-card max-w-sm w-full p-6 space-y-4 animate-fade-in">
            <h3 className="text-base font-bold text-[var(--text-primary)] text-center">Set up Authenticator</h3>
            <p className="text-xs text-[var(--text-secondary)] text-center">
              Scan this QR code with Google Authenticator, then enter the 6-digit code.
            </p>
            {qrCodeUrl && (
              <div className="p-3 bg-white border border-[var(--border-subtle)] rounded-xl mx-auto w-fit">
                <img src={qrCodeUrl} alt="2FA QR Code" className="w-36 h-36 mx-auto" />
              </div>
            )}
            <input
              type="text"
              placeholder="e.g. 123456"
              maxLength={6}
              value={tokenInput}
              onChange={e => setTokenInput(e.target.value)}
              className="saas-input text-center font-mono text-base tracking-widest"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShow2FAModal(false)}
                className="flex-1 saas-btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerify2FA}
                className="flex-1 saas-btn-primary text-xs"
              >
                Verify & Activate
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}