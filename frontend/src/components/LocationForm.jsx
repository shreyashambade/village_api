import { useEffect, useState, useRef, useMemo } from "react";
import Select, { components } from "react-select";
import { User, Mail, Phone, MapPin, Send, CheckCircle2, ArrowLeft, ArrowRight, Loader2, Search, X } from "lucide-react";

const API_BASE = `${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ''}/api/v1`;
const HEADERS = { "X-API-Key": import.meta.env.VITE_API_KEY || 'ak_7527482f47e1e65a3a274ab9e22eba5f' };

// High-performance location cache (in-memory + sessionStorage) to eliminate waterfall delays
const locationCache = new Map();

function getCachedLocation(key) {
  if (locationCache.has(key)) {
    return locationCache.get(key);
  }
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        locationCache.set(key, parsed);
        return parsed;
      }
    }
  } catch (_) {}
  return null;
}

function setCachedLocation(key, data) {
  if (Array.isArray(data) && data.length > 0) {
    locationCache.set(key, data);
    try {
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch (_) {}
  }
}

const DropdownIndicator = (props) => (
  <components.DropdownIndicator {...props}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-slate-400" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  </components.DropdownIndicator>
);

const LoadingIndicator = () => (
  <div className="pr-3">
    <Loader2 className="w-4 h-4 text-[var(--primary)] animate-spin" />
  </div>
);

// Dynamic Theme-Aware React Select Styles matching Stripe/Linear SaaS aesthetics
const rsStyles = {
  control: (base, state) => ({
    ...base,
    backgroundColor: "var(--bg-surface)",
    borderRadius: 8,
    minHeight: 44,
    padding: "0 4px",
    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
    cursor: "pointer",
    borderColor: state.isFocused ? "var(--border-focus)" : "var(--border-subtle)",
    boxShadow: state.isFocused ? "0 0 0 3px var(--primary-subtle)" : "none",
    "&:hover": { borderColor: "var(--primary)" }
  }),
  menu: (base) => ({
    ...base,
    backgroundColor: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 10,
    overflow: "hidden",
    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    zIndex: 999
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? "var(--primary-subtle)" : "transparent",
    color: state.isFocused ? "var(--primary)" : "var(--text-primary)",
    padding: "9px 14px",
    fontSize: 14,
    cursor: "pointer",
    transition: "background-color 0.1s ease"
  }),
  singleValue: (base) => ({
    ...base,
    color: "var(--text-primary)",
    fontSize: 14,
    fontWeight: 500
  }),
  input: (base) => ({
    ...base,
    color: "var(--text-primary)",
    fontSize: 14
  }),
  placeholder: (base) => ({
    ...base,
    color: "var(--text-muted)",
    fontSize: 14
  }),
  indicatorSeparator: () => ({ display: "none" }),
};

function FormField({ label, error, hint, icon: Icon, children }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
          {Icon && <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />}
          <span>{label}</span>
        </label>
        {error && <span className="text-xs font-medium text-rose-500">{error}</span>}
      </div>
      {children}
      {hint && !error && <p className="text-[11px] text-[var(--text-secondary)]">{hint}</p>}
    </div>
  );
}

export default function LocationForm({ onAddressChange, onSuccess }) {
  const [states, setStates] = useState(() => getCachedLocation("village_api_cache_states") || []);
  const [districts, setDistricts] = useState([]);
  const [subdistricts, setSubdistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [autocompleteResults, setAutocompleteResults] = useState([]);
  const [showVillageDropdown, setShowVillageDropdown] = useState(false);
  const villageInputRef = useRef(null);

  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedSubdistrict, setSelectedSubdistrict] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  const [villageSearch, setVillageSearch] = useState("");

  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingSubdistricts, setLoadingSubdistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [loadingAutocomplete, setLoadingAutocomplete] = useState(false);

  const [form, setForm] = useState({ fullName: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);

  // APIs - States (with caching & mount check)
  useEffect(() => {
    const cached = getCachedLocation("village_api_cache_states");
    if (cached && cached.length > 0) {
      setStates(cached);
      return;
    }

    let isMounted = true;
    fetch(`${API_BASE}/states`, { headers: HEADERS })
      .then(r => r.json())
      .then(d => {
        if (!isMounted) return;
        const list = d.data || [];
        setStates(list);
        if (list.length > 0) {
          setCachedLocation("village_api_cache_states", list);
        }
      })
      .catch(console.error);

    return () => { isMounted = false; };
  }, []);

  // Districts (with state_code caching)
  useEffect(() => {
    if (!selectedState) {
      setDistricts([]);
      return;
    }

    const stateCode = selectedState.value;
    const cacheKey = `village_api_cache_districts_${stateCode}`;
    const cached = getCachedLocation(cacheKey);

    setSelectedDistrict(null);
    setSelectedSubdistrict(null);
    setSelectedVillage(null);
    setVillageSearch("");
    setSubdistricts([]);
    setVillages([]);

    if (cached && cached.length > 0) {
      setDistricts(cached);
      return;
    }

    let isMounted = true;
    setLoadingDistricts(true);
    fetch(`${API_BASE}/states/${stateCode}/districts`, { headers: HEADERS })
      .then(r => r.json())
      .then(d => {
        if (!isMounted) return;
        const list = d.data || [];
        setDistricts(list);
        if (list.length > 0) {
          setCachedLocation(cacheKey, list);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setLoadingDistricts(false);
      });

    return () => { isMounted = false; };
  }, [selectedState]);

  // Subdistricts (with district_code caching)
  useEffect(() => {
    if (!selectedDistrict) {
      setSubdistricts([]);
      return;
    }

    const districtCode = selectedDistrict.value;
    const cacheKey = `village_api_cache_subdistricts_${districtCode}`;
    const cached = getCachedLocation(cacheKey);

    setSelectedSubdistrict(null);
    setSelectedVillage(null);
    setVillageSearch("");
    setVillages([]);

    if (cached && cached.length > 0) {
      setSubdistricts(cached);
      return;
    }

    let isMounted = true;
    setLoadingSubdistricts(true);
    fetch(`${API_BASE}/districts/${districtCode}/subdistricts`, { headers: HEADERS })
      .then(r => r.json())
      .then(d => {
        if (!isMounted) return;
        const list = d.data || [];
        setSubdistricts(list);
        if (list.length > 0) {
          setCachedLocation(cacheKey, list);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setLoadingSubdistricts(false);
      });

    return () => { isMounted = false; };
  }, [selectedDistrict]);

  // Villages (with subdistrict_code caching)
  useEffect(() => {
    if (!selectedSubdistrict) {
      setVillages([]);
      return;
    }

    const subdistrictCode = selectedSubdistrict.value;
    const cacheKey = `village_api_cache_villages_${subdistrictCode}`;
    const cached = getCachedLocation(cacheKey);

    setSelectedVillage(null);
    setVillageSearch("");

    if (cached && cached.length > 0) {
      setVillages(cached);
      return;
    }

    let isMounted = true;
    setLoadingVillages(true);
    fetch(`${API_BASE}/subdistricts/${subdistrictCode}/villages?page=1&limit=200`, { headers: HEADERS })
      .then(r => r.json())
      .then(d => {
        if (!isMounted) return;
        const list = d.data || [];
        setVillages(list);
        if (list.length > 0) {
          setCachedLocation(cacheKey, list);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) setLoadingVillages(false);
      });

    return () => { isMounted = false; };
  }, [selectedSubdistrict]);

  // Autocomplete with 280ms debouncing and in-memory caching
  useEffect(() => {
    // If a subdistrict is selected, we filter locally from the subdistrict's villages without firing autocomplete network requests
    if (selectedSubdistrict) {
      return;
    }

    const q = villageSearch ? villageSearch.trim() : "";
    if (q.length < 2) {
      setAutocompleteResults([]);
      setShowVillageDropdown(false);
      return;
    }

    if (selectedVillage && q === selectedVillage.label) return;

    const cacheKey = `village_api_ac_${q.toLowerCase()}`;
    const cached = locationCache.get(cacheKey);
    if (cached) {
      setAutocompleteResults(cached);
      setShowVillageDropdown(true);
      return;
    }

    const t = setTimeout(() => {
      setLoadingAutocomplete(true);
      fetch(`${API_BASE}/autocomplete?q=${encodeURIComponent(q)}&hierarchyLevel=village`, { headers: HEADERS })
        .then(r => r.json())
        .then(d => {
          const results = d.data || [];
          locationCache.set(cacheKey, results);
          setAutocompleteResults(results);
          setShowVillageDropdown(true);
        })
        .catch(console.error)
        .finally(() => setLoadingAutocomplete(false));
    }, 280);

    return () => clearTimeout(t);
  }, [villageSearch, selectedSubdistrict, selectedVillage]);

  // Click outside to dismiss dropdown
  useEffect(() => {
    const handleClick = (e) => {
      if (villageInputRef.current && !villageInputRef.current.contains(e.target)) {
        setShowVillageDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Memoized select dropdown options to avoid re-mapping on every single render
  const stateOptions = useMemo(
    () => states.map(s => ({ value: s.state_code, label: s.state_name })),
    [states]
  );

  const districtOptions = useMemo(
    () => districts.map(d => ({ value: d.district_code, label: d.district_name })),
    [districts]
  );

  const subdistrictOptions = useMemo(
    () => subdistricts.map(s => ({ value: s.subdistrict_code, label: s.subdistrict_name })),
    [subdistricts]
  );

  // Memoized village filtering: capped at 50 to prevent DOM thrashing while keeping instant responsiveness
  const filteredVillages = useMemo(() => {
    if (!villages.length) return [];
    const q = villageSearch ? villageSearch.trim().toLowerCase() : "";
    if (!q) return villages.slice(0, 50);
    return villages.filter(v =>
      (v.village_name && v.village_name.toLowerCase().includes(q)) ||
      (v.label && v.label.toLowerCase().includes(q))
    ).slice(0, 50);
  }, [villages, villageSearch]);

  // Memoized unified village dropdown items (max 50 to guarantee smooth scrolling)
  const villageDropdownList = useMemo(() => {
    if (selectedSubdistrict) {
      return filteredVillages.map(v => ({
        value: v.id || v.village_code,
        label: v.village_name || v.label,
        fullAddress: `${v.village_name || v.label}, ${selectedSubdistrict?.label || ""}, ${selectedDistrict?.label || ""}, ${selectedState?.label || ""}, India`,
        hierarchy: {
          subDistrict: selectedSubdistrict?.label,
          district: selectedDistrict?.label,
          state: selectedState?.label
        }
      }));
    }
    return autocompleteResults.slice(0, 50);
  }, [selectedSubdistrict, filteredVillages, autocompleteResults, selectedDistrict, selectedState]);

  const computedAddress = useMemo(() => {
    if (selectedVillage) {
      return selectedVillage.fullAddress;
    }
    return [villageSearch, selectedSubdistrict?.label, selectedDistrict?.label, selectedState?.label, "India"]
      .filter(Boolean)
      .join(", ");
  }, [selectedVillage, villageSearch, selectedSubdistrict, selectedDistrict, selectedState]);

  const lastAddressRef = useRef("");
  useEffect(() => {
    if (computedAddress !== lastAddressRef.current) {
      lastAddressRef.current = computedAddress;
      onAddressChange(computedAddress);
    }
  }, [computedAddress, onAddressChange]);

  const validateStep1 = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name required";
    if (!form.email.trim() || !form.email.includes("@")) e.email = "Valid business email required";
    if (!form.phone.trim() || form.phone.length < 8) e.phone = "Valid phone number required";
    return e;
  };

  const validateStep2 = () => {
    const e = {};
    if (!selectedState) e.state = "Select a state";
    if (!selectedVillage && !villageSearch.trim()) e.village = "Select or search a village";
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e1 = validateStep1();
    const e2 = validateStep2();
    const e3 = {};
    if (!form.message.trim()) e3.message = "Please include a brief message or requirements";

    const allErrors = { ...e1, ...e2, ...e3 };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (Object.keys(e1).length > 0) setStep(1);
      else if (Object.keys(e2).length > 0) setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ''}/api/public/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.fullName,
          email: form.email,
          phone: form.phone,
          state: selectedState?.label || "",
          district: selectedDistrict?.label || "",
          subdistrict: selectedSubdistrict?.label || "",
          village: selectedVillage?.label || villageSearch || "",
          message: form.message
        })
      });
      const result = await response.json();
      if (response.ok && result.success) {
        onSuccess({ form, fullAddress: computedAddress });
      } else {
        alert("Server message: " + (result.message || "Failed to submit request"));
      }
    } catch (err) {
      console.error(err);
      alert("Submission error. Please verify network connectivity.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="saas-card p-6 sm:p-7 w-full">
      
      {/* ── Stepper Navigation ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 mb-6 pb-4 border-b border-[var(--border-subtle)]">
        {[
          { n: 1, label: "Contact Details" },
          { n: 2, label: "Location Hierarchy" },
          { n: 3, label: "Review & Send" }
        ].map((s, idx) => {
          const isActive = step === s.n;
          const isDone = step > s.n;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (s.n === 2 && Object.keys(validateStep1()).length > 0) return;
                setStep(s.n);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-2 sm:px-3 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? "bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)]"
                  : isDone
                  ? "bg-[var(--bg-surface-subtle)] text-emerald-600 border border-[var(--border-subtle)]"
                  : "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              }`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isDone ? "bg-emerald-600 text-white" : isActive ? "bg-[var(--primary)] text-white" : "bg-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}>
                {isDone ? "✓" : s.n}
              </span>
              <span className="truncate hidden sm:inline">{s.label}</span>
              <span className="truncate sm:hidden">Step {s.n}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* ── STEP 1: Personal & Business Info ────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-4">
            <FormField label="Full Name" error={errors.fullName} icon={User}>
              <input
                type="text"
                placeholder="e.g. Ramesh Patel"
                value={form.fullName}
                onChange={e => {
                  setForm({ ...form, fullName: e.target.value });
                  setErrors({ ...errors, fullName: "" });
                }}
                className="saas-input"
              />
            </FormField>

            <FormField label="Business Email" error={errors.email} icon={Mail} hint="API sandbox credentials will be assigned to this address">
              <input
                type="email"
                placeholder="ramesh@company.in"
                value={form.email}
                onChange={e => {
                  setForm({ ...form, email: e.target.value });
                  setErrors({ ...errors, email: "" });
                }}
                className="saas-input"
              />
            </FormField>

            <FormField label="Phone Number" error={errors.phone} icon={Phone} hint="Format: +91 98765 43210">
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={e => {
                  setForm({ ...form, phone: e.target.value });
                  setErrors({ ...errors, phone: "" });
                }}
                className="saas-input"
              />
            </FormField>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  const errs = validateStep1();
                  if (Object.keys(errs).length > 0) {
                    setErrors(errs);
                    return;
                  }
                  setStep(2);
                }}
                className="w-full saas-btn-primary flex items-center justify-center gap-2 text-sm"
              >
                <span>Continue to Hierarchy Selection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Administrative Hierarchy Selection ─────────────────────── */}
        {step === 2 && (
          <div className="space-y-4">
            <FormField label="1. State / Union Territory" error={errors.state}>
              <Select
                options={stateOptions}
                value={selectedState}
                onChange={val => {
                  setSelectedState(val);
                  setErrors({ ...errors, state: "" });
                }}
                placeholder="Search state..."
                isClearable
                isSearchable
                components={{ DropdownIndicator }}
                styles={rsStyles}
              />
            </FormField>

            <FormField label="2. District">
              <Select
                options={districtOptions}
                value={selectedDistrict}
                onChange={setSelectedDistrict}
                placeholder={loadingDistricts ? "Loading districts..." : "Search district..."}
                isClearable
                isSearchable
                isDisabled={!selectedState || loadingDistricts}
                isLoading={loadingDistricts}
                components={{ DropdownIndicator, LoadingIndicator }}
                styles={rsStyles}
              />
            </FormField>

            <FormField label="3. Sub-District / Block / Tehsil">
              <Select
                options={subdistrictOptions}
                value={selectedSubdistrict}
                onChange={setSelectedSubdistrict}
                placeholder={loadingSubdistricts ? "Loading subdistricts..." : "Search subdistrict..."}
                isClearable
                isSearchable
                isDisabled={!selectedDistrict || loadingSubdistricts}
                isLoading={loadingSubdistricts}
                components={{ DropdownIndicator, LoadingIndicator }}
                styles={rsStyles}
              />
            </FormField>

            <FormField 
              label="4. Village / Area" 
              error={errors.village}
              hint={selectedSubdistrict ? "Select from list or type to search" : "Type 2+ letters to search across India"}
            >
              <div ref={villageInputRef} className="relative">
                <div className="relative">
                  {/* Search Icon: Displayed ONLY when field is empty so it NEVER overlaps with placeholder cursor, typed text, or selected village */}
                  {!villageSearch && (
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none flex items-center justify-center">
                      <Search className="w-4 h-4" />
                    </div>
                  )}
                  
                  <input
                    type="text"
                    value={villageSearch}
                    onChange={e => {
                      const val = e.target.value;
                      setVillageSearch(val);
                      setSelectedVillage(null);
                      setErrors({ ...errors, village: "" });
                      setShowVillageDropdown(true);
                    }}
                    onFocus={() => {
                      if (selectedSubdistrict || autocompleteResults.length > 0 || filteredVillages.length > 0) {
                        setShowVillageDropdown(true);
                      }
                    }}
                    onClick={() => {
                      if (selectedSubdistrict || autocompleteResults.length > 0 || filteredVillages.length > 0) {
                        setShowVillageDropdown(true);
                      }
                    }}
                    placeholder={loadingVillages ? "Loading villages..." : "Search village or area..."}
                    disabled={loadingVillages}
                    style={{ paddingLeft: villageSearch ? '14px' : '38px' }}
                    className={`saas-input pr-10 transition-[padding] duration-150 ${villageSearch ? '!pl-3.5' : '!pl-10'}`}
                  />

                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                    {loadingAutocomplete ? (
                      <Loader2 className="w-4 h-4 text-[var(--primary)] animate-spin" />
                    ) : selectedVillage ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : villageSearch ? (
                      <button
                        type="button"
                        onClick={() => {
                          setVillageSearch("");
                          setSelectedVillage(null);
                          if (selectedSubdistrict) {
                            setShowVillageDropdown(true);
                          } else {
                            setShowVillageDropdown(false);
                          }
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Village Autocomplete & Hierarchical Dropdown */}
                {showVillageDropdown && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl divide-y divide-[var(--border-subtle)] custom-scrollbar">
                    {villageDropdownList.length === 0 ? (
                      <div className="p-4 text-xs text-[var(--text-secondary)] text-center">
                        {loadingVillages 
                          ? "Loading villages..." 
                          : `No villages found matching "${villageSearch}". Try another name.`}
                      </div>
                    ) : (
                      villageDropdownList.map((item, i) => (
                        <div
                          key={item.value || i}
                          onClick={() => {
                            setSelectedVillage(item);
                            setVillageSearch(item.label);
                            setShowVillageDropdown(false);
                            setErrors({ ...errors, village: "" });
                          }}
                          className="p-3 hover:bg-[var(--primary-subtle)] cursor-pointer transition-colors flex items-start gap-2.5"
                        >
                          <span className="text-sm shrink-0 select-none mt-0.5">📍</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{item.label}</p>
                            {item.hierarchy && (
                              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                {[item.hierarchy.subDistrict, item.hierarchy.district, item.hierarchy.state].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </FormField>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="saas-btn-secondary flex items-center gap-1.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const errs = validateStep2();
                  if (Object.keys(errs).length > 0) {
                    setErrors(errs);
                    return;
                  }
                  setStep(3);
                }}
                className="flex-1 saas-btn-primary flex items-center justify-center gap-2 text-sm"
              >
                <span>Continue to Message</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Message & Submission ───────────────────────────────────── */}
        {step === 3 && (
          <div className="space-y-4">
            <FormField label="Inquiry or Integration Requirements" error={errors.message}>
              <textarea
                rows={4}
                placeholder="Describe your use case, estimated API throughput, or custom data needs..."
                value={form.message}
                onChange={e => {
                  setForm({ ...form, message: e.target.value });
                  setErrors({ ...errors, message: "" });
                }}
                className="saas-input resize-y"
              />
            </FormField>

            {/* Summary Review Card */}
            <div className="p-4 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] space-y-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)] uppercase tracking-wider text-[11px] block border-b border-[var(--border-subtle)] pb-1.5">
                Request Summary
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[var(--text-secondary)]">
                <div>
                  <span>Contact: </span>
                  <span className="font-medium text-[var(--text-primary)]">{form.fullName || "—"}</span>
                </div>
                <div>
                  <span>Email: </span>
                  <span className="font-medium text-[var(--text-primary)]">{form.email || "—"}</span>
                </div>
                <div className="sm:col-span-2">
                  <span>Location: </span>
                  <span className="font-medium text-[var(--primary)]">{computedAddress || "No location chosen"}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="saas-btn-secondary flex items-center gap-1.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 saas-btn-primary flex items-center justify-center gap-2 text-sm disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit & Request API Key</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </form>
    </div>
  );
}