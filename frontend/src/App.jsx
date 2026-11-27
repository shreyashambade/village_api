import { useState, useEffect } from "react";
import Hero from "./components/Hero";
import InfoPanel from "./components/InfoPanel";
import LocationForm from "./components/LocationForm";
import AdminDashboard from "./components/AdminDashboard"; 
import ClientDashboard from "./components/ClientDashboard";
import ApiDocs from "./components/ApiDocs";
import { ArrowLeft, Check, CheckCircle2, Sun, Moon, Droplet } from "lucide-react";

export default function App() {
  const [fullAddress, setFullAddress] = useState("");
  const [submittedData, setSubmittedData] = useState(null);
  
  // Theme state: "dark" (Default Deep Navy), "blue" (Midnight Blue), or "light"
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("villageTheme") || "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("villageTheme", theme);
  }, [theme]);

  // Controls view: "demo", "admin", "portal", or "docs"
  const [view, setView] = useState(() => {
    return localStorage.getItem("villageApiView") || "demo";
  });

  useEffect(() => {
    localStorage.setItem("villageApiView", view);
  }, [view]);

  // Listen for browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event) => {
      if (event.state && event.state.view) {
        setView(event.state.view);
      } else {
        setView("demo");
      }
    };

    if (!window.history.state) {
      window.history.replaceState({ view }, '', view === 'demo' ? '/' : `/${view}`);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [view]);

  const navigateTo = (newView) => {
    const path = newView === "demo" ? "/" : `/${newView}`;
    window.history.pushState({ view: newView }, "", path);
    setView(newView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleTheme = (newTheme) => {
    setTheme(newTheme);
  };

  // ── Universal Top Bar for Sub-Views (Admin, Portal, Docs) ─────────────────
  const SubViewTopBar = ({ title, badge }) => (
    <div className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--header-bg)] backdrop-blur-md px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigateTo("demo")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[var(--primary)]" />
          <span>Exit to Explorer</span>
        </button>

        <div className="h-4 w-px bg-[var(--border-subtle)] hidden sm:block" />

        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-[var(--text-primary)] tracking-tight">{title}</span>
          {badge && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)] hidden xs:inline-block">
              {badge}
            </span>
          )}
        </div>
      </div>

      {/* Theme Switcher in Sub-Views */}
      <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => handleToggleTheme('light')}
          className={`p-1.5 rounded-md text-xs font-medium transition-all ${
            theme === 'light' ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          title="Light SaaS Theme"
        >
          <Sun className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleToggleTheme('dark')}
          className={`p-1.5 rounded-md text-xs font-medium transition-all ${
            theme === 'dark' ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          title="Dark Navy Theme"
        >
          <Moon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleToggleTheme('blue')}
          className={`p-1.5 rounded-md text-xs font-medium transition-all ${
            theme === 'blue' ? 'bg-[var(--bg-surface)] text-sky-400 shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          title="Midnight Blue Theme"
        >
          <Droplet className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  // ── Admin Dashboard View ───────────────────────────────────────────────────
  if (view === "admin") {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] transition-colors duration-200 relative overflow-hidden">
        <div className="animated-bg-container" aria-hidden="true">
          <div className="ambient-glow-1" />
          <div className="ambient-glow-2" />
          <div className="ambient-grid" />
        </div>
        <div className="relative z-10">
          <SubViewTopBar title="VillageAPI Administrative Console" badge="Admin" />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <AdminDashboard onBackToDemo={() => navigateTo("demo")} />
          </main>
        </div>
      </div>
    );
  }

  // ── B2B Developer Portal & API Docs View ───────────────────────────────────
  if (view === "portal" || view === "docs") {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] transition-colors duration-200 relative overflow-hidden">
        <div className="animated-bg-container" aria-hidden="true">
          <div className="ambient-glow-1" />
          <div className="ambient-glow-2" />
          <div className="ambient-grid" />
        </div>
        <div className="relative z-10">
          <SubViewTopBar 
            title={view === "portal" ? "B2B Developer Portal" : "Interactive API Reference"} 
            badge={view === "portal" ? "Keys & Quotas" : "REST v1"}
          />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {view === "portal" ? (
              <ClientDashboard 
                onOpenDocs={() => navigateTo("docs")} 
                onClosePortal={() => navigateTo("demo")}
              />
            ) : (
              <ApiDocs onCloseDocs={() => navigateTo("portal")} />
            )}
          </main>
        </div>
      </div>
    );
  }

  // ── Redesigned Request Submitted Success Screen ────────────────────────────
  if (submittedData) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-4 sm:p-6 transition-colors duration-200 relative overflow-hidden">
        <div className="animated-bg-container" aria-hidden="true">
          <div className="ambient-mesh" />
          <div className="ambient-glow-1" />
          <div className="ambient-glow-2" />
          <div className="ambient-glow-3" />
          <div className="ambient-glow-4" />
          <div className="ambient-particle particle-1" />
          <div className="ambient-particle particle-2" />
          <div className="ambient-particle particle-3" />
          <div className="ambient-particle particle-4" />
          <div className="ambient-particle particle-5" />
          <div className="ambient-particle particle-6" />
          <div className="ambient-grid" />
        </div>

        {/* Centered Premium SaaS Success Card */}
        <div className="w-full max-w-md saas-card p-8 sm:p-10 text-center space-y-6 relative z-10 border border-white/[0.1] bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-2xl rounded-2xl reveal-fade-up">
          {/* Polished Green Success Checkmark with Soft Glow */}
          <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-xl animate-pulse" />
            <div className="relative w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
              <Check className="w-7 h-7 stroke-[2.5]" />
            </div>
          </div>

          {/* Bold Modern Heading & Confirmation Message */}
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Request Submitted
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-xs mx-auto">
              We&apos;ll get back to you at{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {submittedData?.form?.email || "your email address"}
              </span>.
            </p>
          </div>

          {/* Single Primary Action: Blue-to-Indigo Gradient CTA */}
          <div className="pt-2">
            <button
              onClick={() => setSubmittedData(null)}
              className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Location Explorer View ───────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] transition-colors duration-200 flex flex-col relative overflow-hidden">
      {/* Live Animated Background */}
      <div className="animated-bg-container" aria-hidden="true">
        <div className="ambient-mesh" />
        <div className="ambient-glow-1" />
        <div className="ambient-glow-2" />
        <div className="ambient-glow-3" />
        <div className="ambient-glow-4" />
        <div className="ambient-particle particle-1" />
        <div className="ambient-particle particle-2" />
        <div className="ambient-particle particle-3" />
        <div className="ambient-particle particle-4" />
        <div className="ambient-particle particle-5" />
        <div className="ambient-particle particle-6" />
        <div className="ambient-grid" />
      </div>

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <Hero 
          onAdminClick={() => navigateTo("admin")} 
          onPortalClick={() => navigateTo("portal")} 
          onDocsClick={() => navigateTo("docs")}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          activeView={view}
        />

        {/* Main Grid Viewport with Staggered Entrance Animations */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            
            {/* Left Column: Metric Cards & Live Preview */}
            <div className="lg:col-span-5 w-full order-2 lg:order-1 reveal-fade-up delay-200">
              <InfoPanel fullAddress={fullAddress} />
            </div>

            {/* Right Column: Cascaded Location Search & Inquiry Form */}
            <div className="lg:col-span-7 w-full order-1 lg:order-2 reveal-fade-up delay-300">
              <LocationForm 
                onAddressChange={(newAddress) => setFullAddress(newAddress)} 
                onSuccess={(data) => setSubmittedData(data)} 
              />
            </div>

          </div>
        </main>

        {/* Clean B2B SaaS Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8 px-4 sm:px-6 text-center text-xs text-[var(--text-secondary)] space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
            <button onClick={() => navigateTo("demo")} className="text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors">Location Explorer</button>
            <span className="text-[var(--border-subtle)]">·</span>
            <button onClick={() => navigateTo("portal")} className="text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors">Developers</button>
            <span className="text-[var(--border-subtle)]">·</span>
            <button onClick={() => navigateTo("docs")} className="text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors">API Reference</button>
            <span className="text-[var(--border-subtle)]">·</span>
            <button onClick={() => navigateTo("admin")} className="text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors">Console</button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            © 2026 VillageAPI. Standardized administrative hierarchy data for India.
          </p>
        </footer>
      </div>
    </div>
  );
}