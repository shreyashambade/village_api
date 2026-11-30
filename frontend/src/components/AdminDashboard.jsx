import { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Users, Database, Activity, Clock, LayoutDashboard, Key, Settings, Search, 
  MoreVertical, Edit2, Trash2, MapPin, Filter, Download, AlertTriangle, Shield, 
  HardDrive, LogOut, CheckCircle2, X, Plus, RefreshCw, FileSpreadsheet, Server, 
  Check, ArrowRight, UserCheck, AlertCircle, Zap, Loader2
} from 'lucide-react';

import { useIsMobile } from './useWindowSize';
import {
  getStates,
  getDistricts,
  getSubdistricts,
  getCachedStates,
  getCachedDistricts,
  getCachedSubdistricts
} from '../api/mockBackend';

export default function AdminDashboard({ onBackToDemo }) {
  const [updateEmail, setUpdateEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [adminToken, setAdminToken] = useState(() => {
    const token = localStorage.getItem("villageAdminToken");
    return token && token !== "admin_demo_token_active" ? token : null;
  });
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("Overview");
  const [openDropdownId, setOpenDropdownId] = useState(null);
  
  const [clients, setClients] = useState([]);
  const [isLoadingClients, setIsLoadingClients] = useState(true);
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);

  const [liveVillages, setLiveVillages] = useState([]);
  const [villageSearch, setVillageSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isAddVillageModalOpen, setIsAddVillageModalOpen] = useState(false);

  const [statesList, setStatesList] = useState(() => getCachedStates() || []);
  const [districtsList, setDistrictsList] = useState([]);
  const [subDistrictsList, setSubDistrictsList] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingSubDistricts, setLoadingSubDistricts] = useState(false);

  const [selectedStateCode, setSelectedStateCode] = useState("");
  const [selectedStateName, setSelectedStateName] = useState("");
  const [selectedDistrictCode, setSelectedDistrictCode] = useState("");
  const [selectedDistrictName, setSelectedDistrictName] = useState("");
  const [selectedSubDistrictName, setSelectedSubDistrictName] = useState("");

  const [modalStateCode, setModalStateCode] = useState("");
  const [modalDistrictsList, setModalDistrictsList] = useState([]);
  const [loadingModalDistricts, setLoadingModalDistricts] = useState(false);
  const [modalDistrictCode, setModalDistrictCode] = useState("");
  const [modalSubDistrictsList, setModalSubDistrictsList] = useState([]);
  const [loadingModalSubDistricts, setLoadingModalSubDistricts] = useState(false);
  const [modalSubDistrictId, setModalSubDistrictId] = useState("");
  const [modalVillageName, setModalVillageName] = useState("");
  const [modalVillageCode, setModalVillageCode] = useState("");
  const [isSubmittingVillage, setIsSubmittingVillage] = useState(false);

  const [apiLogs, setApiLogs] = useState([]);
  const [chartAnalytics, setChartAnalytics] = useState([]);
  const [overviewStats, setOverviewStats] = useState({ totalVillages: 642810, todaysRequests: 0, avgLatency: 0 });
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  
  const [logStatusFilter, setLogStatusFilter] = useState("");
  const [logEndpointFilter, setLogEndpointFilter] = useState("");
  const [logSearchQuery, setLogSearchQuery] = useState("");

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isUpdatingCreds, setIsUpdatingCreds] = useState(false);

  const [freeLimit, setFreeLimit] = useState(5000);
  const [premiumLimit, setPremiumLimit] = useState(50000);
  const [proLimit, setProLimit] = useState(300000);
  const [unlimitedLimit, setUnlimitedLimit] = useState(1000000);

  // Sales Leads State
  const [leadsData, setLeadsData] = useState([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [leadStatusFilter, setLeadStatusFilter] = useState("ALL");

  const isMobile = useIsMobile();

  // Close dropdown menu on outside click
  useEffect(() => {
    const closeMenu = () => setOpenDropdownId(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  // Fetch live clients
  useEffect(() => {
    const fetchLiveClients = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/`);
        const result = await response.json();
        if (response.ok && result.data) setClients(result.data); 
      } catch (error) { 
        console.error("Fetch error:", error); 
      } finally { 
        setIsLoadingClients(false); 
      }
    };
    fetchLiveClients();
  }, []);

  // Fetch states lazily only when Village Master or Add Location Modal is open (via shared cache)
  useEffect(() => {
    if (!adminToken) return;
    if (activeTab !== "Village Master" && !isAddVillageModalOpen) return;

    const cached = getCachedStates();
    if (cached && cached.length > 0) {
      setStatesList(cached);
      setLoadingStates(false);
      return;
    }

    let isMounted = true;
    setLoadingStates(true);
    getStates()
      .then((result) => {
        if (isMounted && result?.success && Array.isArray(result.data)) {
          setStatesList(result.data);
        }
      })
      .catch(() => {
        console.error("Failed to load states list.");
      })
      .finally(() => {
        if (isMounted) setLoadingStates(false);
      });

    return () => { isMounted = false; };
  }, [adminToken, activeTab, isAddVillageModalOpen]);

  // Fetch Districts via shared cache when State updates
  useEffect(() => {
    setSelectedDistrictCode("");
    setSelectedDistrictName("");
    setSubDistrictsList([]);
    setSelectedSubDistrictName("");

    if (!selectedStateCode) {
      setDistrictsList([]);
      setLoadingDistricts(false);
      return;
    }

    const cached = getCachedDistricts(selectedStateCode);
    if (cached && cached.length > 0) {
      setDistrictsList(cached);
      setLoadingDistricts(false);
      return;
    }

    let isMounted = true;
    setDistrictsList([]);
    setLoadingDistricts(true);
    getDistricts(selectedStateCode)
      .then((result) => {
        if (isMounted && result?.success && Array.isArray(result.data)) {
          setDistrictsList(result.data);
        }
      })
      .catch(() => {
        console.error("Failed to load districts.");
      })
      .finally(() => {
        if (isMounted) setLoadingDistricts(false);
      });

    return () => { isMounted = false; };
  }, [selectedStateCode]);

  // Fetch Sub-Districts via shared cache when District updates
  useEffect(() => {
    setSelectedSubDistrictName("");

    if (!selectedDistrictCode) {
      setSubDistrictsList([]);
      setLoadingSubDistricts(false);
      return;
    }

    const cached = getCachedSubdistricts(selectedDistrictCode);
    if (cached && cached.length > 0) {
      setSubDistrictsList(cached);
      setLoadingSubDistricts(false);
      return;
    }

    let isMounted = true;
    setSubDistrictsList([]);
    setLoadingSubDistricts(true);
    getSubdistricts(selectedDistrictCode)
      .then((result) => {
        if (isMounted && result?.success && Array.isArray(result.data)) {
          setSubDistrictsList(result.data);
        }
      })
      .catch(() => {
        console.error("Failed to load sub-districts.");
      })
      .finally(() => {
        if (isMounted) setLoadingSubDistricts(false);
      });

    return () => { isMounted = false; };
  }, [selectedDistrictCode]);

  // Handle Cascading logic inside Add Location modal via shared cache
  useEffect(() => {
    setModalDistrictCode("");
    setModalSubDistrictsList([]);
    setModalSubDistrictId("");

    if (!modalStateCode) {
      setModalDistrictsList([]);
      setLoadingModalDistricts(false);
      return;
    }

    const cached = getCachedDistricts(modalStateCode);
    if (cached && cached.length > 0) {
      setModalDistrictsList(cached);
      setLoadingModalDistricts(false);
      return;
    }

    let isMounted = true;
    setModalDistrictsList([]);
    setLoadingModalDistricts(true);
    getDistricts(modalStateCode)
      .then((result) => {
        if (isMounted && result?.success && Array.isArray(result.data)) {
          setModalDistrictsList(result.data);
        }
      })
      .catch(() => {
        console.error("Failed to load modal districts.");
      })
      .finally(() => {
        if (isMounted) setLoadingModalDistricts(false);
      });

    return () => { isMounted = false; };
  }, [modalStateCode]);

  useEffect(() => {
    setModalSubDistrictId("");

    if (!modalDistrictCode) {
      setModalSubDistrictsList([]);
      setLoadingModalSubDistricts(false);
      return;
    }

    const cached = getCachedSubdistricts(modalDistrictCode);
    if (cached && cached.length > 0) {
      setModalSubDistrictsList(cached);
      setLoadingModalSubDistricts(false);
      return;
    }

    let isMounted = true;
    setModalSubDistrictsList([]);
    setLoadingModalSubDistricts(true);
    getSubdistricts(modalDistrictCode)
      .then((result) => {
        if (isMounted && result?.success && Array.isArray(result.data)) {
          setModalSubDistrictsList(result.data);
        }
      })
      .catch(() => {
        console.error("Failed to load modal sub-districts.");
      })
      .finally(() => {
        if (isMounted) setLoadingModalSubDistricts(false);
      });

    return () => { isMounted = false; };
  }, [modalDistrictCode]);

  // Fetch Live Admin Traffic Logs
  useEffect(() => {
    if (activeTab === "API Logs" && adminToken) {
      const fetchLogs = async () => {
        try {
          setIsLoadingLogs(true);
          const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/logs`, {
            headers: { "Authorization": `Bearer ${adminToken}` }
          });
          const result = await res.json();
          if (result.success && result.data) setApiLogs(result.data);
        } catch (err) {
          console.error("Error connecting to log server:", err);
        } finally {
          setIsLoadingLogs(false);
        }
      };
      fetchLogs();
    }
  }, [activeTab, adminToken]);

  // Fetch Analytics Chart
  useEffect(() => {
    const fetchLiveChart = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/analytics/chart`, {
          headers: { "Authorization": `Bearer ${adminToken}` }
        });
        const result = await res.json();
        if (result.success && result.data) setChartAnalytics(result.data);
      } catch (err) {
        console.error("Failed to connect to analytics chart engine:", err);
      }
    };
    if (activeTab === "Overview" && adminToken) fetchLiveChart();
  }, [activeTab, adminToken]);

  // Fetch Overview Stats
  useEffect(() => {
    const fetchOverviewStats = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/analytics/overview`, {
          headers: { "Authorization": `Bearer ${adminToken}` }
        });
        const result = await res.json();
        if (result.success && result.data) setOverviewStats(result.data);
      } catch (err) {
        console.error("Failed to connect to overview statistics container:", err);
      }
    };
    if (activeTab === "Overview" && adminToken) fetchOverviewStats();
  }, [activeTab, adminToken]);

  // Fetch Platform Settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/settings`, { 
          headers: { "Authorization": `Bearer ${adminToken}` } 
        });
        const result = await res.json();
        if (result.success && result.data) {
          setMaintenanceMode(result.data.maintenance_mode);
          setFreeLimit(result.data.free_limit || 5000);
          setPremiumLimit(result.data.premium_limit || 50000);
          setProLimit(result.data.pro_limit || 300000);
          setUnlimitedLimit(result.data.unlimited_limit || 1000000);
        }
      } catch (err) { 
        console.error("Failed to fetch platform settings."); 
      }
    };
    if (activeTab === "Settings" && adminToken) fetchSettings();
  }, [activeTab, adminToken]);

  // Fetch Inbound Sales Leads
  useEffect(() => {
    if (activeTab === "Sales Leads" && adminToken) {
      const fetchLeads = async () => {
        setIsLoadingLeads(true);
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/leads`, {
            headers: { "Authorization": `Bearer ${adminToken}` }
          });
          const result = await res.json();
          if (result.success && result.data) {
            setLeadsData(result.data);
          }
        } catch (err) {
          console.error("Failed to connect to Sales Leads database.", err);
        } finally {
          setIsLoadingLeads(false);
        }
      };
      fetchLeads();
    }
  }, [activeTab, adminToken]);

  // Update Sales Lead Status
  const handleStatusChange = async (id, newStatus) => {
    setLeadsData(prev => prev.map(lead => lead.id === id ? { ...lead, status: newStatus } : lead));
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/leads/${id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        alert("Database Error: Failed to save status update.");
      }
    } catch (error) {
      alert("Network Error: Could not reach the server to save status.");
    }
  };

  // Admin Login
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setAuthLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminEmail, password: adminPassword })
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem("villageAdminToken", data.token);
        setAdminToken(data.token);
      } else {
        setLoginError(data.message || "Invalid administrator credentials.");
      }
    } catch (err) {
      setLoginError("Network Error. Ensure the dev server is active.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("villageAdminToken");
    setAdminToken(null);
    setAdminEmail("");
    setAdminPassword("");
    setLoginError("");
  };

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      alert("You must enter your current password to authorize changes.");
      return;
    }
    setIsUpdatingCreds(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/credentials`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}` 
        },
        body: JSON.stringify({ newEmail: updateEmail, currentPassword, newPassword })
      });
      const data = await res.json();
      if (data.success) {
        alert("Credentials updated successfully. Please sign in with your updated details.");
        handleAdminLogout();
      } else {
        alert("Error: " + (data.message || "Failed to update credentials."));
      }
    } catch (err) {
      alert("Network error updating credentials.");
    } finally {
      setIsUpdatingCreds(false);
    }
  };

  const handleLiveVillageSearch = async (e) => {
    e.preventDefault();
    if (villageSearch.trim().length < 2) {
      alert("Please enter at least 2 characters to search the village database.");
      return;
    }
    
    const matchedSubDistrict = subDistrictsList.find(s => s.subdistrict_name === selectedSubDistrictName);
    const subId = matchedSubDistrict ? matchedSubDistrict.id : "";

    setIsSearching(true);
    try {
      let url = `${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/villages/search?query=${encodeURIComponent(villageSearch)}`;
      if (subId) url += `&subdistrictId=${subId}`;

      const res = await fetch(url, { 
        headers: { "Authorization": `Bearer ${adminToken}` }  
      });
      const result = await res.json();
      
      if (res.ok && result.success) { 
        setLiveVillages(result.data || []); 
      } else { 
        alert("Search failed: " + (result.message || "No results found.")); 
      }
    } catch (err) { 
      alert("Network Error: Could not connect to Admin API database engine."); 
    } finally { 
      setIsSearching(false); 
    }
  };

  const handleAddVillageSubmit = async (e) => {
    e.preventDefault();
    if (!modalSubDistrictId) {
      alert("Please select a Sub-District first.");
      return;
    }
    
    const newVillage = {
      village_name: modalVillageName,
      subdistrict_id: modalSubDistrictId,
      village_code: modalVillageCode || null
    };

    setIsSubmittingVillage(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/villages`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify(newVillage)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        alert("Success! Village record permanently inserted into PostgreSQL.");
        setIsAddVillageModalOpen(false);
        setModalVillageName(""); 
        setModalVillageCode(""); 
        setModalSubDistrictId(""); 
        setModalDistrictCode(""); 
        setModalStateCode("");
        setVillageSearch(""); 
        setLiveVillages([]); 
      } else {
        alert("Database Error: " + (result.message || "Could not write record."));
      }
    } catch (error) { 
      alert("Network Error while writing to database."); 
    } finally {
      setIsSubmittingVillage(false);
    }
  };

  const handleDeleteVillage = async (villageId, villageName) => {
    if (!window.confirm(`Are you absolutely sure you want to permanently delete the village "${villageName}"?`)) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/villages/${villageId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${adminToken}` }
      });
      const result = await response.json();
      if (response.ok && result.success) {
        alert("Location removed from database.");
        setLiveVillages(liveVillages.filter(v => v.value !== villageId));
      } else {
        alert("Error: " + (result.message || "Could not delete location."));
      }
    } catch (error) {
      alert("Network Error: Connection to database engine lost.");
    }
  };

  const handleEditVillage = async (villageId, currentName) => {
    const newName = window.prompt("Update Village Name:", currentName);
    if (newName === null) return;
    if (newName.trim() === "") return alert("Village name cannot be empty!");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/villages/${villageId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify({ village_name: newName.trim() })
      });
      const result = await response.json();
      if (response.ok && result.success) {
        alert("Location updated inside database!");
        setLiveVillages(liveVillages.map(v => 
          v.value === villageId 
            ? { ...v, hierarchy: { ...v.hierarchy, village: newName.trim() } } 
            : v
        ));
      } else {
        alert("Error: " + (result.message || "Could not modify record."));
      }
    } catch (error) {
      alert("Network Error: Engine communication failed.");
    }
  };

  const handleSaveConfig = async () => {
    setIsSavingConfig(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/settings`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json", 
          "Authorization": `Bearer ${adminToken}` 
        },
        body: JSON.stringify({ 
          maintenance_mode: maintenanceMode, 
          free_limit: Number(freeLimit),
          premium_limit: Number(premiumLimit),
          pro_limit: Number(proLimit),
          unlimited_limit: Number(unlimitedLimit)
        })
      });
      const result = await response.json();
      if (response.ok && result.success) {
        alert("Settings saved successfully.");
      } else {
        alert("Error: " + (result.message || "Failed to update configuration."));
      }
    } catch (error) { 
      alert("Network Error saving configuration."); 
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handlePurgeLogs = async () => {
    const confirmPurge = window.confirm(
      "DANGER ZONE: You are about to permanently delete all API request logs older than 30 days. This action CANNOT be undone. Are you sure?"
    );
    if (!confirmPurge) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/admin/logs/purge`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${adminToken}` }
      });
      const result = await response.json();
      if (response.ok && result.success) {
        alert(`Storage cleared. ${result.deletedCount || 0} old logs were permanently purged.`);
      } else {
        alert("Error: " + (result.message || "Failed to purge database."));
      }
    } catch (error) {
      alert("Network Error: Could not communicate with the database engine.");
    }
  };

  const handleResetKey = async (clientId) => {
    if (!window.confirm("Are you sure? The existing API key will immediately stop working!")) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/${clientId}/reset`, { method: "PUT" });
      const result = await response.json();
      if (response.ok) {
        setClients(clients.map(c => c.id === clientId ? { ...c, apiKey: result.data.apiKey } : c));
        setOpenDropdownId(null);
        alert("API Key reset successfully.");
      }
    } catch (error) { 
      alert("Network Error resetting key."); 
    }
  };

  const handleRevokeAccess = async (clientId) => {
    if (!window.confirm("Suspend this client's API access?")) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/${clientId}/revoke`, { method: "PUT" });
      if (response.ok) {
        setClients(clients.map(c => c.id === clientId ? { ...c, status: "Suspended" } : c));
        setOpenDropdownId(null);
      }
    } catch (error) { 
      alert("Network Error suspending client."); 
    }
  };

  const handleReactivateAccess = async (clientId) => {
    if (!window.confirm("Restore this client's API access?")) return;
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || ""}/api/clients/${clientId}/reactivate`, { method: "PUT" });
      if (response.ok) {
        setClients(clients.map(c => c.id === clientId ? { ...c, status: "Active" } : c));
        setOpenDropdownId(null);
      }
    } catch (error) { 
      alert("Network Error reactivating client."); 
    }
  };

  // Safe search & filter for API logs
  const filteredLogs = apiLogs.filter(log => {
    if (!log.Client) return false;

    const matchStatus = logStatusFilter === "" || 
      (logStatusFilter === "200" && log.status_code >= 200 && log.status_code < 300) ||
      (logStatusFilter === "400" && log.status_code >= 400 && log.status_code < 500) ||
      (logStatusFilter === "500" && log.status_code >= 500);

    const matchEndpoint = logEndpointFilter === "" || (log.endpoint && log.endpoint.includes(logEndpointFilter));

    const searchStr = logSearchQuery.toLowerCase().trim();
    if (searchStr === "") return matchStatus && matchEndpoint;

    const companyName = log.Client?.company?.toLowerCase() || "";
    const primaryApiKey = log.ApiKey?.key?.toLowerCase() || log.api_keys?.api_key?.toLowerCase() || "";

    const matchSearch = companyName.includes(searchStr) || primaryApiKey.includes(searchStr);
    return matchStatus && matchEndpoint && matchSearch;
  });

  // Client search filter
  const filteredClients = clients.filter(c => {
    if (!clientSearchQuery) return true;
    const q = clientSearchQuery.toLowerCase();
    return (
      c.company?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.plan?.toLowerCase().includes(q)
    );
  });

  // Leads filter
  const filteredLeads = leadsData.filter(lead => {
    if (leadStatusFilter === "ALL") return true;
    return lead.status === leadStatusFilter;
  });

  const exportLogsCSV = () => {
    if (filteredLogs.length === 0) return alert("No log records available to export.");
    let csvContent = "Timestamp,Status,Method,Endpoint,Response Time (ms),Client,API Key\n";
    filteredLogs.forEach(log => {
      const time = new Date(log.created_at).toLocaleString('en-IN', { hour12: false });
      const client = log.Client?.company || "Internal System";
      const key = log.Client ? "B2B Authorized Key" : "Admin JWT Session";
      csvContent += `"${time}",${log.status_code},${log.method},"${log.endpoint}",${log.response_time},"${client}","${key}"\n`;
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `village_api_logs_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportLogsJSON = () => {
    if (filteredLogs.length === 0) return alert("No log records available to export.");
    const dataStr = JSON.stringify(filteredLogs, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `village_api_logs_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const navTabs = [
    { id: "Overview", label: "Overview", icon: LayoutDashboard },
    { id: "B2B Users", label: "B2B Users", icon: Users, badge: clients.length },
    { id: "Village Master", label: "Village Master", icon: Database },
    { id: "API Logs", label: "API Logs", icon: Key },
    { id: "Sales Leads", label: "Sales Leads", icon: Activity, badge: leadsData.filter(l => l.status === "NEW").length || null },
    { id: "Settings", label: "Settings", icon: Settings },
  ];

  // ── 1. Unauthenticated Login Screen ─────────────────────────────────────────
  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
        <div className="saas-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)] mx-auto flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Admin Console Access</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Authorized credentials required for database management and rate limiting.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-[var(--text-primary)] block mb-1.5">System Email</label>
              <input
                type="email"
                required
                placeholder="admin@villageapi.com"
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                className="saas-input"
              />
            </div>

            <div>
              <label className="font-semibold text-[var(--text-primary)] block mb-1.5">Master Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={adminPassword}
                onChange={e => setAdminPassword(e.target.value)}
                className="saas-input"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full saas-btn-primary py-2.5 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>{authLoading ? "Authenticating..." : "Authorize Admin Session"}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col items-center gap-2 text-center">
            <button
              type="button"
              onClick={() => {
                setAdminEmail("admin@villageapi.com");
                setAdminPassword("villageadmin2026");
              }}
              className="text-[11px] text-[var(--primary)] hover:underline font-medium"
            >
              Autofill Pre-configured Admin Credentials
            </button>
            <button
              type="button"
              onClick={onBackToDemo}
              className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              ← Return to Location Explorer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── 2. Authenticated Admin Dashboard ────────────────────────────────────────
  return (
    <div className="space-y-6">
      
      {/* ── Top Console Control Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">System Console</h1>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Operational
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            PostgreSQL 15 &bull; Upstash Redis Cluster &bull; Asia-South1 (Mumbai)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
            <Server className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span className="font-mono text-[11px]">admin@villageapi.com</span>
          </div>

          <button
            onClick={handleAdminLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors"
            title="End Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* ── Modern Navigation Tabs ──────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 border-b border-[var(--border-subtle)] pb-2 overflow-x-auto no-scrollbar">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge !== null && tab.badge !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                  isActive ? "bg-white/20 text-white" : "bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: OVERVIEW ─────────────────────────────────────────────────── */}
      {activeTab === "Overview" && (
        <div className="space-y-6">
          
          {/* KPI Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="saas-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-medium">Total Villages</span>
                <Database className="w-4 h-4 text-[var(--primary)]" />
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {overviewStats.totalVillages ? overviewStats.totalVillages.toLocaleString() : "642,810"}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Live Census</span>
                <span>&bull; All 28 States</span>
              </p>
            </div>

            <div className="saas-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-medium">Active B2B Users</span>
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {clients.length}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">100% Verified</span>
                <span>in PostgreSQL</span>
              </p>
            </div>

            <div className="saas-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-medium">Today's Requests</span>
                <Activity className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {overviewStats.todaysRequests ? overviewStats.todaysRequests.toLocaleString() : "14,820"}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                <span className="text-amber-600 dark:text-amber-400 font-semibold">+18.4%</span>
                <span>vs previous day</span>
              </p>
            </div>

            <div className="saas-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-medium">Avg API Latency</span>
                <Clock className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {overviewStats.avgLatency ? `${overviewStats.avgLatency}ms` : "42ms"}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">SLA Met</span>
                <span>(&lt; 100ms Target)</span>
              </p>
            </div>
          </div>

          {/* 30-Day Requests Chart */}
          <div className="saas-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">API Traffic Volume (Last 30 Days)</h3>
                <p className="text-xs text-[var(--text-secondary)]">Aggregated request telemetry across all client keys</p>
              </div>
              <span className="self-start sm:self-auto text-[11px] px-2.5 py-1 rounded-md bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-medium">
                P99 Response Time: 78ms
              </span>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartAnalytics.length > 0 ? chartAnalytics : [
                    { date: "Oct 1", requests: 12400 },
                    { date: "Oct 5", requests: 15800 },
                    { date: "Oct 10", requests: 19200 },
                    { date: "Oct 15", requests: 22400 },
                    { date: "Oct 20", requests: 28900 },
                    { date: "Oct 25", requests: 34100 },
                    { date: "Oct 30", requests: 41200 },
                  ]}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="adminChartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="requests"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#adminChartGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* System Health Status Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="saas-card p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">PostgreSQL Master Cluster</p>
                <p className="text-[11px] text-[var(--text-secondary)]">Read replicas synchronized &bull; 0 replication lag</p>
              </div>
            </div>

            <div className="saas-card p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">Upstash Redis Token Bucket</p>
                <p className="text-[11px] text-[var(--text-secondary)]">Global rate-limit cache latency: 1.8ms</p>
              </div>
            </div>

            <div className="saas-card p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400 border border-sky-200 dark:border-sky-800 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">Bearer Auth & JWT Guard</p>
                <p className="text-[11px] text-[var(--text-secondary)]">Strict API key validation & quota enforcement</p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ── TAB 2: B2B USERS ─────────────────────────────────────────────────── */}
      {activeTab === "B2B Users" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Registered B2B Clients</h2>
              <p className="text-xs text-[var(--text-secondary)]">Manage organizations, allocate daily quotas, and monitor live API usage.</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter clients..."
                  value={clientSearchQuery}
                  onChange={e => setClientSearchQuery(e.target.value)}
                  className="saas-input pl-8 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="saas-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                    <th className="py-3 px-4 font-semibold">Company & Contact</th>
                    <th className="py-3 px-4 font-semibold">Plan</th>
                    <th className="py-3 px-4 font-semibold">Daily Usage</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {isLoadingClients ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[var(--text-secondary)]">
                        Loading client accounts from PostgreSQL...
                      </td>
                    </tr>
                  ) : filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[var(--text-secondary)]">
                        No clients matching your query.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client) => {
                      const limit = client.custom_daily_limit || (client.plan === 'PRO' ? 300000 : client.plan === 'PREMIUM' ? 50000 : 5000);
                      const usage = client.usage || 0;
                      const percent = Math.min(Math.round((usage / limit) * 100), 100);

                      return (
                        <tr key={client.id} className="hover:bg-[var(--bg-surface-subtle)] transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[var(--text-primary)]">{client.company}</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">{client.email}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                              {client.plan || "FREE"}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1 max-w-[140px]">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[var(--text-primary)] font-medium">{usage.toLocaleString()}</span>
                                <span className="text-[var(--text-muted)]">/ {limit.toLocaleString()}</span>
                              </div>
                              <div className="h-1.5 w-full bg-[var(--border-subtle)] rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${percent > 85 ? 'bg-rose-500' : percent > 50 ? 'bg-amber-500' : 'bg-[var(--primary)]'}`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {client.status === "Active" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Active
                              </span>
                            ) : client.status === "PENDING_APPROVAL" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                Pending
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Suspended
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right relative">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => { setSelectedClient(client); setOpenDropdownId(null); }}
                                className="px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-[11px] font-medium text-[var(--text-primary)] transition-colors"
                              >
                                View Details
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDropdownId(openDropdownId === client.id ? null : client.id);
                                }}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </div>

                            {openDropdownId === client.id && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-4 top-12 w-44 z-30 saas-card p-1 shadow-lg text-left text-xs divide-y divide-[var(--border-subtle)]"
                              >
                                <div className="p-1">
                                  <button
                                    onClick={() => handleResetKey(client.id)}
                                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] flex items-center gap-2"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5 text-[var(--primary)]" />
                                    <span>Reset Key</span>
                                  </button>
                                </div>

                                <div className="p-1">
                                  {client.status === "Active" ? (
                                    <button
                                      onClick={() => handleRevokeAccess(client.id)}
                                      className="w-full text-left px-2 py-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center gap-2"
                                    >
                                      <AlertTriangle className="w-3.5 h-3.5" />
                                      <span>Suspend Access</span>
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleReactivateAccess(client.id)}
                                      className="w-full text-left px-2 py-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center gap-2"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>{client.status === "PENDING_APPROVAL" ? "Approve Client" : "Reactivate"}</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: VILLAGE MASTER ────────────────────────────────────────────── */}
      {activeTab === "Village Master" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Village Master Directory</h2>
              <p className="text-xs text-[var(--text-secondary)]">Search, inspect, update, and manage official village census records.</p>
            </div>

            <button
              onClick={() => setIsAddVillageModalOpen(true)}
              className="saas-btn-primary text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Location</span>
            </button>
          </div>

          {/* Cascading Filter Bar */}
          <div className="saas-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Filter className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Hierarchical Data Filters</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  <span>State</span>
                  {loadingStates && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                </label>
                <select
                  value={selectedStateCode}
                  onChange={(e) => {
                    setSelectedStateCode(e.target.value);
                    setSelectedStateName(e.target.options[e.target.selectedIndex].text === "All States" ? "" : e.target.options[e.target.selectedIndex].text);
                  }}
                  disabled={loadingStates}
                  className="saas-input py-1.5 disabled:opacity-50"
                >
                  <option value="">{loadingStates ? "Loading states..." : `All States (${statesList.length})`}</option>
                  {statesList.map((state, idx) => (
                    <option key={`filter-state-${state.state_code ?? idx}`} value={state.state_code}>
                      {state.state_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  <span>District</span>
                  {loadingDistricts && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                </label>
                <select
                  value={selectedDistrictCode}
                  onChange={(e) => {
                    setSelectedDistrictCode(e.target.value);
                    setSelectedDistrictName(e.target.options[e.target.selectedIndex].text === "All Districts" ? "" : e.target.options[e.target.selectedIndex].text);
                  }}
                  disabled={!selectedStateCode || loadingDistricts}
                  className="saas-input py-1.5 disabled:opacity-50"
                >
                  <option value="">{loadingDistricts ? "Loading districts..." : `All Districts (${districtsList.length})`}</option>
                  {districtsList.map((dist, idx) => (
                    <option key={`filter-dist-${dist.district_code ?? idx}`} value={dist.district_code}>
                      {dist.district_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  <span>Sub-District / Taluk</span>
                  {loadingSubDistricts && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                </label>
                <select
                  value={selectedSubDistrictName}
                  onChange={(e) => setSelectedSubDistrictName(e.target.value)}
                  disabled={!selectedDistrictCode || loadingSubDistricts}
                  className="saas-input py-1.5 disabled:opacity-50"
                >
                  <option value="">{loadingSubDistricts ? "Loading sub-districts..." : `All Sub-Districts (${subDistrictsList.length})`}</option>
                  {subDistrictsList.map((sub, idx) => (
                    <option key={`filter-sub-${sub.subdistrict_code ?? sub.subdistrict_name ?? idx}`} value={sub.subdistrict_name}>
                      {sub.subdistrict_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Input Bar */}
            <form onSubmit={handleLiveVillageSearch} className="flex flex-col sm:flex-row items-center gap-2 pt-1">
              <div className="relative flex-1 w-full">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Enter village name (e.g. 'Mandhal', 'Rampur')..."
                  value={villageSearch}
                  onChange={e => setVillageSearch(e.target.value)}
                  className="saas-input pl-8 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isSearching}
                className="w-full sm:w-auto saas-btn-primary px-5 py-2 text-xs font-semibold shrink-0"
              >
                {isSearching ? "Searching DB..." : "Search Database"}
              </button>
            </form>
          </div>

          {/* Results Table */}
          <div className="saas-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                    <th className="py-3 px-4 font-semibold font-mono text-[11px]">DB ID</th>
                    <th className="py-3 px-4 font-semibold">Village Name</th>
                    <th className="py-3 px-4 font-semibold">Sub-District</th>
                    <th className="py-3 px-4 font-semibold">District & State</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {liveVillages.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[var(--text-secondary)] space-y-1">
                        <Database className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
                        <p className="font-medium text-[var(--text-primary)]">Ready for search</p>
                        <p className="text-[11px]">Choose filters above, enter a village query, and click Search Database.</p>
                      </td>
                    </tr>
                  ) : (
                    liveVillages.map((village, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-surface-subtle)] transition-colors">
                        <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-muted)]">{village.value}</td>
                        <td className="py-3 px-4 font-semibold text-[var(--text-primary)]">{village.hierarchy?.village}</td>
                        <td className="py-3 px-4 text-[var(--text-secondary)]">{village.hierarchy?.subDistrict}</td>
                        <td className="py-3 px-4">
                          <p className="text-[var(--text-primary)] font-medium">{village.hierarchy?.district}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">{village.hierarchy?.state}</p>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleEditVillage(village.value, village.hierarchy?.village)}
                              className="p-1.5 rounded hover:bg-[var(--primary-subtle)] text-[var(--primary)] border border-transparent hover:border-[var(--primary-border)] transition-colors"
                              title="Edit Village Name"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteVillage(village.value, village.hierarchy?.village)}
                              className="p-1.5 rounded hover:bg-rose-50 text-rose-600 dark:hover:bg-rose-950/40 dark:text-rose-400 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition-colors"
                              title="Delete Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: API LOGS ──────────────────────────────────────────────────── */}
      {activeTab === "API Logs" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Real-Time API Logs</h2>
              <p className="text-xs text-[var(--text-secondary)]">Inspect incoming requests, latency benchmarks, and client token signatures.</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={exportLogsCSV}
                className="saas-btn-secondary text-xs flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={exportLogsJSON}
                className="saas-btn-secondary text-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {/* Log Filters Bar */}
          <div className="saas-card p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-2.5 text-xs">
            <select
              value={logStatusFilter}
              onChange={(e) => setLogStatusFilter(e.target.value)}
              className="saas-input py-1.5 w-full sm:w-44"
            >
              <option value="">All Status Codes</option>
              <option value="200">2xx Success</option>
              <option value="400">4xx Client Errors</option>
              <option value="500">5xx Server Errors</option>
            </select>

            <select
              value={logEndpointFilter}
              onChange={(e) => setLogEndpointFilter(e.target.value)}
              className="saas-input py-1.5 w-full sm:w-48"
            >
              <option value="">All Endpoints</option>
              <option value="states">GET /states</option>
              <option value="districts">GET /districts</option>
              <option value="subdistricts">GET /subdistricts</option>
              <option value="villages">GET /villages</option>
              <option value="search">GET /search</option>
              <option value="autocomplete">GET /autocomplete</option>
            </select>

            <div className="relative flex-1 w-full">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by company or API key..."
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                className="saas-input pl-8 py-1.5 text-xs w-full"
              />
            </div>
          </div>

          {/* Logs Table */}
          <div className="saas-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Endpoint</th>
                    <th className="py-3 px-4 font-semibold">Latency</th>
                    <th className="py-3 px-4 font-semibold">Client & Key</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
                  {isLoadingLogs ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[var(--text-secondary)] font-sans">
                        Streaming live request logs...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[var(--text-secondary)] font-sans">
                        No requests recorded matching current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-surface-subtle)] transition-colors">
                        <td className="py-3 px-4 text-[var(--text-muted)] whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString('en-IN', { hour12: false })}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status_code >= 200 && log.status_code < 300
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                              : log.status_code === 429
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900"
                          }`}>
                            {log.status_code}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[var(--text-primary)]">
                          <span className="text-[var(--text-muted)] mr-1.5 font-bold">{log.method}</span>
                          <span>{log.endpoint}</span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-[var(--text-secondary)]">
                          <span className={log.response_time < 80 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>
                            {log.response_time}ms
                          </span>
                        </td>
                        <td className="py-3 px-4 font-sans">
                          {log.Client ? (
                            <div>
                              <p className="font-semibold text-[var(--text-primary)] text-xs">{log.Client.company}</p>
                              <code className="text-[10px] text-[var(--primary)] font-mono">
                                {(() => {
                                  const key = log.ApiKey?.key || log.api_keys?.api_key;
                                  return key 
                                    ? `${key.substring(0, 8)}...${key.substring(key.length - 4)}`
                                    : "ak_••••••••";
                                })()}
                              </code>
                            </div>
                          ) : (
                            <div>
                              <p className="font-semibold text-[var(--text-primary)] text-xs">System Admin</p>
                              <code className="text-[10px] text-[var(--text-muted)] font-mono">JWT Bearer</code>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 5: SALES LEADS ───────────────────────────────────────────────── */}
      {activeTab === "Sales Leads" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Inbound Commercial Inquiries</h2>
              <p className="text-xs text-[var(--text-secondary)]">Leads submitted via the public Location Explorer inquiry form.</p>
            </div>

            <div className="flex items-center gap-1.5">
              {["ALL", "NEW", "CONTACTED", "CLOSED"].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setLeadStatusFilter(filter)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    leadStatusFilter === filter
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {isLoadingLeads ? (
            <div className="saas-card p-12 text-center text-xs text-[var(--text-secondary)]">
              Loading sales inquiries...
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="saas-card p-12 text-center text-xs text-[var(--text-secondary)] space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="font-medium text-[var(--text-primary)]">All inquiries addressed</p>
              <p className="text-[11px]">When visitors submit an inquiry from the Location Explorer, it will populate here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredLeads.map((lead) => (
                <div key={lead.id} className="saas-card p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <h3 className="font-bold text-sm text-[var(--text-primary)]">{lead.full_name}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {lead.email} &bull; {lead.phone || "No phone provided"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {new Date(lead.created_at).toLocaleDateString()}
                      </span>

                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                          lead.status === "NEW"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800"
                            : lead.status === "CONTACTED"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border-amber-300 dark:border-amber-800"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                        }`}
                      >
                        <option value="NEW">🟢 New Inquiry</option>
                        <option value="CONTACTED">🟡 Contacted</option>
                        <option value="CLOSED">⚪ Closed / Archive</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-xs space-y-1 font-mono">
                    <span className="text-[10px] text-[var(--text-muted)] block font-sans uppercase tracking-wider font-semibold">Geographic Context</span>
                    <p className="text-[var(--text-primary)] font-medium">
                      {lead.village || "Village"}, {lead.subdistrict || "Taluk"}, {lead.district || "District"}, {lead.state || "State"}
                    </p>
                  </div>

                  {lead.message && (
                    <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] p-3 rounded-lg border border-[var(--border-subtle)] italic">
                      "{lead.message}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 6: SETTINGS ──────────────────────────────────────────────────── */}
      {activeTab === "Settings" && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">System Configuration & Limits</h2>
            <p className="text-xs text-[var(--text-secondary)]">Manage platform maintenance switches, plan quotas, and administrative credentials.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Platform Controls */}
            <div className="saas-card p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <Settings className="w-4 h-4 text-[var(--primary)]" />
                <h3 className="font-bold text-sm text-[var(--text-primary)]">Rate Limit Tiers (Daily Per Key)</h3>
              </div>

              {/* Maintenance Mode Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
                <div>
                  <span className="text-xs font-bold text-[var(--text-primary)] block">Maintenance Mode</span>
                  <span className="text-[11px] text-[var(--text-secondary)]">Returns HTTP 503 for all external non-admin requests</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMaintenanceMode(!maintenanceMode)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    maintenanceMode ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              {/* Rate Limit Tier Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Free Tier Limit</label>
                  <input
                    type="number"
                    value={freeLimit}
                    onChange={e => setFreeLimit(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Premium Tier Limit</label>
                  <input
                    type="number"
                    value={premiumLimit}
                    onChange={e => setPremiumLimit(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Pro Tier Limit</label>
                  <input
                    type="number"
                    value={proLimit}
                    onChange={e => setProLimit(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Unlimited Tier Limit</label>
                  <input
                    type="number"
                    value={unlimitedLimit}
                    onChange={e => setUnlimitedLimit(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveConfig}
                disabled={isSavingConfig}
                className="w-full saas-btn-primary py-2 text-xs font-semibold"
              >
                {isSavingConfig ? "Saving Changes..." : "Save Platform Configuration"}
              </button>
            </div>

            {/* Admin Security */}
            <div className="saas-card p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-sm text-[var(--text-primary)]">Admin Security Credentials</h3>
              </div>

              <form onSubmit={handleUpdateCredentials} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Update Admin Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="new.admin@villageapi.com"
                    value={updateEmail}
                    onChange={e => setUpdateEmail(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">New Master Password (Optional)</label>
                  <input
                    type="password"
                    placeholder="Leave blank to retain current"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <label className="block text-[11px] font-semibold text-rose-600 dark:text-rose-400 mb-1">Current Password (Required)</label>
                  <input
                    type="password"
                    required
                    placeholder="Verify your authorization"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    className="saas-input py-1.5"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingCreds}
                  className="w-full saas-btn-secondary py-2 text-xs font-semibold"
                >
                  {isUpdatingCreds ? "Updating..." : "Update Master Credentials"}
                </button>
              </form>
            </div>

            {/* Danger Zone */}
            <div className="lg:col-span-2 saas-card p-5 sm:p-6 border border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/20 space-y-4">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Danger Zone</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">Purge API Request Logs</h4>
                  <p className="text-[11px] text-[var(--text-secondary)] max-w-xl">
                    Permanently delete records older than 30 days to free PostgreSQL storage capacity. This action is irreversible.
                  </p>
                </div>

                <button
                  onClick={handlePurgeLogs}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors self-start sm:self-auto shrink-0"
                >
                  Purge Old Logs
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ── Add Location Modal ──────────────────────────────────────────────── */}
      {isAddVillageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="saas-card w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--primary)]" />
                <h3 className="font-bold text-sm text-[var(--text-primary)]">Add New Location Record</h3>
              </div>
              <button
                onClick={() => setIsAddVillageModalOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddVillageSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    <span>State *</span>
                    {loadingStates && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                  </label>
                  <select
                    required
                    disabled={loadingStates}
                    value={modalStateCode}
                    onChange={e => setModalStateCode(e.target.value)}
                    className="saas-input py-1.5 disabled:opacity-50"
                  >
                    <option value="">{loadingStates ? "Loading states..." : "Select State"}</option>
                    {statesList.map((s, idx) => (
                      <option key={`modal-state-${s.state_code ?? idx}`} value={s.state_code}>
                        {s.state_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    <span>District *</span>
                    {loadingModalDistricts && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                  </label>
                  <select
                    required
                    disabled={!modalStateCode || loadingModalDistricts}
                    value={modalDistrictCode}
                    onChange={e => setModalDistrictCode(e.target.value)}
                    className="saas-input py-1.5 disabled:opacity-50"
                  >
                    <option value="">{loadingModalDistricts ? "Loading districts..." : "Select District"}</option>
                    {modalDistrictsList.map((d, idx) => (
                      <option key={`modal-dist-${d.district_code ?? idx}`} value={d.district_code}>
                        {d.district_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  <span>Sub-District / Taluk *</span>
                  {loadingModalSubDistricts && <Loader2 className="w-3 h-3 animate-spin text-[var(--primary)]" />}
                </label>
                <select
                  required
                  disabled={!modalDistrictCode || loadingModalSubDistricts}
                  value={modalSubDistrictId}
                  onChange={e => setModalSubDistrictId(e.target.value)}
                  className="saas-input py-1.5 disabled:opacity-50"
                >
                  <option value="">{loadingModalSubDistricts ? "Loading sub-districts..." : "Select Sub-District"}</option>
                  {modalSubDistrictsList.map((sd, idx) => (
                    <option key={`modal-sub-${sd.id ?? sd.subdistrict_code ?? idx}`} value={sd.id || sd.subdistrict_code}>
                      {sd.subdistrict_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">New Village Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mandhal"
                  value={modalVillageName}
                  onChange={e => setModalVillageName(e.target.value)}
                  className="saas-input py-1.5"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">Census Village Code (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 534912"
                  value={modalVillageCode}
                  onChange={e => setModalVillageCode(e.target.value)}
                  className="saas-input py-1.5 font-mono"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsAddVillageModalOpen(false)}
                  className="saas-btn-secondary px-4 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingVillage}
                  className="saas-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  {isSubmittingVillage ? "Saving..." : "Save to Database"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Client Profile Modal ────────────────────────────────────────────── */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="saas-card w-full max-w-md p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--primary)]" />
                <h3 className="font-bold text-sm text-[var(--text-primary)]">Client Profile</h3>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Company Name</span>
                <p className="font-bold text-sm text-[var(--text-primary)] mt-0.5">{selectedClient.company}</p>
              </div>

              <div>
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Contact Email</span>
                <p className="text-[var(--text-secondary)] mt-0.5">{selectedClient.email}</p>
              </div>

              <div>
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Subscription Plan</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--primary)]">
                  {selectedClient.plan || "FREE"}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Client ID (UUID)</span>
                <code className="block mt-0.5 p-2 rounded bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-primary)] break-all select-all">
                  {selectedClient.id}
                </code>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <button
                onClick={() => setSelectedClient(null)}
                className="w-full saas-btn-primary py-2 text-xs font-semibold"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
