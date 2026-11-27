import { useState, useEffect } from 'react';
import { 
  Compass, 
  Terminal, 
  Shield, 
  Menu, 
  X, 
  Sun,
  Moon, 
  Droplet
} from 'lucide-react';

export default function Hero({ 
  onAdminClick, 
  onPortalClick, 
  onDocsClick, 
  theme = 'dark', 
  onToggleTheme,
  activeView = 'demo'
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      {/* ── Modern Premium SaaS Navigation Bar ───────────────────────────────── */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-[var(--bg-canvas)]/90 backdrop-blur-xl border-b border-white/[0.08] shadow-lg shadow-black/25' 
          : 'bg-transparent backdrop-blur-md border-b border-white/[0.05]'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Brand Logo & Title */}
          <div 
            className="flex items-center gap-3 cursor-pointer shrink-0 group select-none" 
            onClick={() => { if (activeView !== 'demo') window.history.pushState({}, '', '/'); window.location.reload(); }}
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 ring-1 ring-white/20 group-hover:scale-105 transition-transform duration-200">
              <Compass className="w-4 h-4 transition-transform group-hover:rotate-45 duration-300" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                Village<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400">API</span>
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[var(--text-muted)] border border-white/[0.08] hidden sm:inline-block">
                v1.0
              </span>
            </div>
          </div>

          {/* Right Header Section: [ Theme Toggle ] [ Console ] [ Developers ] */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Clean Segmented Theme Switcher: Dark / Blue / Light */}
            <div className="flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => onToggleTheme && onToggleTheme('dark')}
                title="Dark Navy Theme (Default)"
                className={`p-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white/[0.12] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleTheme && onToggleTheme('blue')}
                title="Midnight Blue Theme"
                className={`p-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  theme === 'blue'
                    ? 'bg-sky-500/20 text-sky-400 shadow-xs border border-sky-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Droplet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleTheme && onToggleTheme('light')}
                title="Light SaaS Theme"
                className={`p-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desktop Navigation Links: Strictly Console & Developers */}
            <nav className="hidden md:flex items-center gap-2.5">
              {onAdminClick && (
                <button
                  onClick={onAdminClick}
                  className={`group relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-white/[0.12] text-white border border-white/25 shadow-sm'
                      : 'text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/20 backdrop-blur-sm shadow-xs'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400 transition-colors" />
                  <span>Console</span>
                </button>
              )}

              {onPortalClick && (
                <button
                  onClick={onPortalClick}
                  className={`group relative inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide text-white transition-all duration-200 cursor-pointer shadow-sm shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 ${
                    activeView === 'portal'
                      ? 'bg-gradient-to-r from-indigo-500 to-blue-500 border border-indigo-300/40'
                      : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 border border-indigo-400/30 hover:border-indigo-300/50'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 text-indigo-200 group-hover:text-white transition-colors" />
                  <span>Developers</span>
                </button>
              )}
            </nav>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-200 hover:bg-white/[0.08] transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* ── Mobile Menu Dropdown ────────────────────────────────────────── */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[var(--bg-canvas)]/95 backdrop-blur-xl px-4 py-3.5 space-y-2.5 animate-fadeIn">
            {onAdminClick && (
              <button
                onClick={() => { setMobileMenuOpen(false); onAdminClick(); }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-semibold transition-colors ${
                  activeView === 'admin'
                    ? 'bg-white/[0.12] text-white border border-white/20'
                    : 'text-slate-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-slate-400" />
                  <span>Console</span>
                </span>
                <span className="text-xs text-slate-400 font-mono">Manage</span>
              </button>
            )}

            {onPortalClick && (
              <button
                onClick={() => { setMobileMenuOpen(false); onPortalClick(); }}
                className="w-full flex items-center justify-between p-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 border border-indigo-400/30 transition-all shadow-md shadow-indigo-600/20"
              >
                <span className="flex items-center gap-2.5">
                  <Terminal className="w-4 h-4 text-indigo-200" />
                  <span>Developers</span>
                </span>
                <span className="text-xs text-indigo-100 font-mono">Keys & Docs</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* ── Hero Section (Stripe/Linear style) with Content Reveals ─────────── */}
      <section className="px-4 sm:px-6 lg:px-8 pt-10 pb-6 sm:pt-14 sm:pb-8 text-center max-w-4xl mx-auto">
        {/* Clean Kicker */}
        <p className="text-xs sm:text-sm font-semibold text-[var(--primary)] tracking-wide uppercase mb-3 reveal-fade-up">
          India Location & Address Intelligence
        </p>

        {/* Crisp Headline */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] mb-4 leading-tight reveal-fade-up delay-100">
          Standardized Administrative Hierarchy APIs for India
        </h1>

        {/* Subhead */}
        <p className="text-sm sm:text-base md:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed mb-6 reveal-fade-up delay-200">
          Fast, structured access across 600,000+ villages, 5,000+ subdistricts, 459 districts, and 28 states. Sub-100ms response times, real-time autocomplete, and enterprise-grade validation.
        </p>

        {/* Proof metrics row */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)] font-medium reveal-fade-up delay-300">
          <span><strong className="text-[var(--text-primary)] font-semibold font-mono tabular-nums">600K+</strong> Villages</span>
          <span aria-hidden="true" className="text-[var(--border-subtle)]">·</span>
          <span><strong className="text-[var(--text-primary)] font-semibold font-mono tabular-nums">459</strong> Districts</span>
          <span aria-hidden="true" className="text-[var(--border-subtle)]">·</span>
          <span><strong className="text-[var(--text-primary)] font-semibold font-mono tabular-nums">28</strong> States & UTs</span>
          <span aria-hidden="true" className="text-[var(--border-subtle)]">·</span>
          <span><strong className="text-[var(--primary)] font-semibold font-mono tabular-nums">&lt;100ms</strong> Latency</span>
        </div>
      </section>
    </>
  );
}