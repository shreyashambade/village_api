import { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  Globe2, 
  Zap, 
  Search, 
  GitBranch, 
  ShieldCheck, 
  Activity, 
  Copy, 
  Check, 
  Code2, 
  ChevronRight 
} from 'lucide-react';

export default function InfoPanel({ fullAddress }) {
  const [copied, setCopied] = useState(false);
  const [showJsonView, setShowJsonView] = useState(false);

  const handleCopy = () => {
    if (!fullAddress) return;
    navigator.clipboard.writeText(fullAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addressParts = fullAddress ? fullAddress.split(',').map(s => s.trim()).filter(Boolean) : [];

  const mockPayload = {
    status: 200,
    success: true,
    data: {
      standardized_address: fullAddress || "Select an address on the right to preview",
      hierarchy: {
        village: addressParts[0] || null,
        subdistrict: addressParts[1] || null,
        district: addressParts[2] || null,
        state: addressParts[3] || null,
        country: "India"
      },
      verified: true,
      latency_ms: 14
    }
  };

  return (
    <div className="w-full space-y-5">
      
      {/* ── Key Metrics Grid (2x2) ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { value: "600K+", label: "Villages Indexed", desc: "Census 2011 & updates", icon: Building2 },
          { value: "459", label: "Districts", desc: "Administrative units", icon: MapPin },
          { value: "28", label: "States & UTs", desc: "Nationwide coverage", icon: Globe2 },
          { value: "<100ms", label: "Response Time", desc: "In-memory caching", icon: Zap },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="saas-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/30 hover:shadow-md hover:shadow-indigo-500/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
                  {item.value}
                </span>
                <div className="p-1.5 rounded-md bg-[var(--primary-subtle)] text-[var(--primary)]">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* ── Live Address Preview Card ──────────────────────────────────────── */}
      <div className="saas-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Standardized Address Preview
            </h3>
          </div>

          {fullAddress && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowJsonView(!showJsonView)}
                className="text-[11px] font-medium px-2 py-1 rounded bg-[var(--bg-surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1"
                title="Toggle JSON Response"
              >
                <Code2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>{showJsonView ? 'Text' : 'JSON'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[var(--primary-subtle)] hover:bg-[var(--primary-border)] text-[var(--primary)] transition-colors flex items-center gap-1"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {fullAddress ? (
          showJsonView ? (
            <pre className="text-xs font-mono text-[var(--code-text)] bg-[var(--code-bg)] p-3 rounded-lg overflow-x-auto leading-relaxed max-h-48">
              {JSON.stringify(mockPayload, null, 2)}
            </pre>
          ) : (
            <div className="space-y-3">
              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-snug">
                {fullAddress}
              </p>

              {/* Hierarchy Breadcrumbs */}
              {addressParts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 text-[11px] text-[var(--text-secondary)] pt-1">
                  {addressParts.map((part, index) => (
                    <span key={index} className="inline-flex items-center">
                      <span className="px-1.5 py-0.5 rounded bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] font-medium">
                        {part}
                      </span>
                      {index < addressParts.length - 1 && (
                        <ChevronRight className="w-3 h-3 text-[var(--text-muted)] mx-0.5" />
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
          <div className="py-4 text-center space-y-1">
            <MapPin className="w-5 h-5 text-[var(--text-muted)] mx-auto" />
            <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
              Select your State, District, and Village on the right to view real-time standardization and hierarchy.
            </p>
          </div>
        )}
      </div>

      {/* ── Enterprise Features List ───────────────────────────────────────── */}
      <div className="saas-card p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2.5">
          Platform Capabilities
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {[
            { title: "Real-time Autocomplete", desc: "Sub-string matching", icon: Search },
            { title: "4-Level Hierarchy", desc: "State to Village", icon: GitBranch },
            { title: "High-Throughput SLAs", desc: "50K+ RPS available", icon: Zap },
            { title: "B2B API Tokens", desc: "Daily rate limit meters", icon: ShieldCheck },
            { title: "Standardized Data", desc: "Logistics & KYC ready", icon: Building2 },
            { title: "Live Analytics", desc: "Console request logging", icon: Activity },
          ].map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div 
                key={i} 
                className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-start gap-2.5"
              >
                <div className="p-1 rounded bg-[var(--bg-surface)] text-[var(--primary)] shrink-0 mt-0.5">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text-primary)] text-[12px] truncate">{feat.title}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}