import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  History,
  Laptop,
  Network,
  Play,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import AddWebsiteModal from "../components/dashboard/AddWebsiteModal";
import StatusBadge from "../components/common/StatusBadge";
import { agentsService, websitesService } from "../services/api";
import { TARGET_TYPE_LABELS, TARGET_TYPES } from "../utils/urlValidator";

const TARGET_ICON = {
  [TARGET_TYPES.PUBLIC]: Globe,
  [TARGET_TYPES.LOCALHOST]: Laptop,
  [TARGET_TYPES.LOCAL_NETWORK]: Network,
};

function formatInterval(seconds) {
  if (!seconds) return "60s";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)}m`;
}

function getStatusBadge(status) {
  switch (status) {
    case "online":
      return { label: "Website Online", variant: "success" };
    case "offline":
      return { label: "Website Offline", variant: "error" };
    case "dns_failed":
      return { label: "DNS Resolution Failed", variant: "error" };
    case "timeout":
      return { label: "Connection Timeout", variant: "warning" };
    case "ssrf_blocked":
      return { label: "SSRF Blocked", variant: "warning" };
    case "error":
      return { label: "Monitoring Error", variant: "error" };
    case "agent_offline":
      return { label: "Local Agent Offline", variant: "warning" };
    default:
      return { label: "Pending Check", variant: "neutral" };
  }
}

const AGENT_RUN_COMMAND =
  ".\\.venv\\Scripts\\python.exe agent\\local_agent.py";

export default function WebsitesPage({ searchQuery = "" }) {
  const [websites, setWebsites] = useState([]);
  const [connectedAgentsList, setConnectedAgentsList] = useState([]);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkingId, setCheckingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sitesData, agentsData] = await Promise.all([
        websitesService.listWebsites(),
        agentsService.listAgents(),
      ]);
      setWebsites(sitesData);
      setConnectedAgentsList(
        agentsData.filter((a) => a.status === "connected")
      );
      setError("");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load websites from backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    const connectedAgents = connectedAgentsList.length;
  const primaryAgent = connectedAgentsList[0] || null;

  const handleCopyAgentCommand = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_RUN_COMMAND);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS/test contexts
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredWebsites = normalizedQuery
    ? websites.filter(
        (site) =>
          site.name.toLowerCase().includes(normalizedQuery) ||
          site.url.toLowerCase().includes(normalizedQuery)
      )
    : websites;

  return () => clearInterval(timer);
  }, [loadData]);

  const handleAddWebsite = async (payload) => {
    await websitesService.createWebsite(payload);
    await loadData();
  };

  const handleCheckNow = async (websiteId) => {
    setCheckingId(websiteId);
    setError("");
    try {
      await websitesService.checkWebsite(websiteId);
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to run website check."
      );
    } finally {
      setCheckingId(null);
    }
  };

  const handleDeleteWebsite = async (websiteId) => {
    try {
      await websitesService.deleteWebsite(websiteId);
      setWebsites((prev) => prev.filter((site) => site.id !== websiteId));
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to delete website."
      );
    }
  };

  const handleOpenHistory = async (site) => {
    setHistoryTarget(site);
    setHistoryLoading(true);
    try {
      const rows = await websitesService.getHistory(site.id);
      setHistoryRows(rows);
    } catch {
      setHistoryRows([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const connectedAgents = connectedAgentsList.length;
  const primaryAgent = connectedAgentsList[0] || null;

  const handleCopyAgentCommand = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_RUN_COMMAND);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS/test contexts
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredWebsites = normalizedQuery
    ? websites.filter(
        (site) =>
          site.name.toLowerCase().includes(normalizedQuery) ||
          site.url.toLowerCase().includes(normalizedQuery)
      )
    : websites;

  return (
    <div className="space-y-6">
      {/* Local Monitoring Agent Status Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-4 shadow-card lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
              connectedAgents > 0
                ? "bg-[#159B72]/10 text-[#159B72]"
                : "bg-[#E5A33D]/15 text-[#B7791F]"
            }`}
          >
            {connectedAgents > 0 ? (
              <Wifi className="h-4 w-4" />
            ) : (
              <WifiOff className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#172B3A]">
                Local Monitoring Agent
              </h3>
              <StatusBadge
                label={
                  connectedAgents > 0
                    ? `Connected (${connectedAgents})`
                    : "Disconnected"
                }
                variant={connectedAgents > 0 ? "success" : "warning"}
              />
            </div>
            {connectedAgents > 0 && primaryAgent ? (
              <p className="mt-1 text-xs text-[#718096]">
                Active agent{" "}
                <span className="font-mono font-medium text-[#172B3A]">
                  {primaryAgent.name}
                </span>{" "}
                ({primaryAgent.hostname || "localhost"}) &middot; Last
                heartbeat:{" "}
                {primaryAgent.last_seen_at
                  ? new Date(primaryAgent.last_seen_at).toLocaleTimeString()
                  : "just now"}
                .
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#718096]">
                Start the local agent on your machine to check Localhost and
                Local Network targets.{" "}
                <span className="font-medium text-[#172B3A]">
                  Local Agent Offline
                </span>{" "}
                is distinct from target application failures.
              </p>
            )}
          </div>
        </div>

        {connectedAgents === 0 && (
          <div className="flex shrink-0 items-center gap-2 rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2">
            <Terminal className="h-3.5 w-3.5 shrink-0 text-[#087E8B]" />
            <code className="whitespace-nowrap font-mono text-xs text-[#172B3A]">
              {AGENT_RUN_COMMAND}
            </code>
            <button
              type="button"
              onClick={handleCopyAgentCommand}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E3E9ED] bg-[#FFFFFF] px-2 py-1 text-[11px] font-medium text-[#172B3A] transition-colors hover:border-[#087E8B]/40"
            >
              {copiedCmd ? (
                <>
                  <Check className="h-3 w-3 text-[#159B72]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#718096]" />
                  Copy
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Header & Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-[#172B3A]">
            Monitoring Targets (Public &amp; Local)
          </h2>
          <p className="mt-1 text-xs text-[#718096]">
            Public websites are checked directly by the backend with SSRF
            protection. Localhost &amp; LAN targets are checked by the
            authenticated local agent.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-xs font-medium text-[#172B3A] transition-colors hover:bg-[#FFFFFF]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#087E8B]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#087E8B] px-4 py-2 text-xs font-medium text-white shadow-card transition-colors duration-150 hover:bg-[#066873]"
          >
            <Plus className="h-4 w-4" />
            Add Website
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#D95757]/30 bg-[#D95757]/10 p-4 text-xs text-[#D95757]">
          {error}
        </div>
      )}

      {/* Unified Targets Table */}
      <div className="overflow-hidden rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E3E9ED] bg-[#F4F7F8] text-xs uppercase tracking-wider text-[#718096]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Target</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">HTTP / Latency</th>
                <th className="px-5 py-3.5 font-semibold">Availability</th>
                <th className="px-5 py-3.5 font-semibold">Last Checked</th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E9ED]">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-[#718096]"
                  >
                    Loading monitoring targets...
                  </td>
                </tr>
              ) : filteredWebsites.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-[#718096]"
                  >
                    {normalizedQuery
                      ? `No targets match "${searchQuery}".`
                      : 'No data available yet. Click "Add Website" to register your first target.'}
                  </td>
                </tr>
              ) : (
                filteredWebsites.map((site) => {
                  const typeKey = site.target_type || TARGET_TYPES.PUBLIC;
                  const TypeIcon = TARGET_ICON[typeKey] || Globe;
                  const isLocal = typeKey !== TARGET_TYPES.PUBLIC;
                  const badge = getStatusBadge(site.status);

                  const connectedAgents = connectedAgentsList.length;
  const primaryAgent = connectedAgentsList[0] || null;

  const handleCopyAgentCommand = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_RUN_COMMAND);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS/test contexts
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredWebsites = normalizedQuery
    ? websites.filter(
        (site) =>
          site.name.toLowerCase().includes(normalizedQuery) ||
          site.url.toLowerCase().includes(normalizedQuery)
      )
    : websites;

  return (
                    <tr
                      key={site.id}
                      className="transition-colors duration-150 hover:bg-[#F4F7F8]/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
                            <TypeIcon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-[#172B3A]">
                              {site.name}
                            </p>
                            <a
                              href={site.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#087E8B] hover:underline"
                            >
                              <span>{site.url}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            {site.last_error && (
                              <p className="mt-0.5 text-[11px] text-[#D95757]">
                                {site.last_error}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <StatusBadge
                            label={
                              TARGET_TYPE_LABELS[typeKey] || "Public Website"
                            }
                            variant={isLocal ? "info" : "neutral"}
                          />
                          <div className="flex items-center gap-1 text-[11px] text-[#718096]">
                            <Clock className="h-3 w-3" />
                            {formatInterval(site.interval_seconds)}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          label={badge.label}
                          variant={badge.variant}
                        />
                      </td>
                      <td className="px-5 py-4 text-xs text-[#172B3A]">
                        <div>
                          <span className="font-mono font-medium">
                            {site.last_status_code ?? "—"}
                          </span>
                          <span className="mx-1.5 text-[#718096]">&middot;</span>
                          <span className="font-mono">
                            {site.last_response_time_ms != null
                              ? `${site.last_response_time_ms} ms`
                              : "—"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs font-medium text-[#172B3A]">
                        {site.availability_percent != null
                          ? `${site.availability_percent}% (${site.total_checks})`
                          : "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#718096]">
                        {site.last_checked_at
                          ? new Date(site.last_checked_at).toLocaleString()
                          : "Never"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {!isLocal && (
                            <button
                              type="button"
                              onClick={() => handleCheckNow(site.id)}
                              disabled={checkingId === site.id}
                              title="Run HTTP check now"
                              className="rounded-lg p-1.5 text-[#087E8B] transition-colors hover:bg-[#087E8B]/10 disabled:opacity-50"
                            >
                              <Play className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenHistory(site)}
                            title="View check history"
                            className="rounded-lg p-1.5 text-[#718096] transition-colors hover:bg-[#F4F7F8] hover:text-[#172B3A]"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWebsite(site.id)}
                            title="Delete target"
                            className="rounded-lg p-1.5 text-[#718096] transition-colors hover:bg-[#D95757]/10 hover:text-[#D95757]"
                            aria-label={`Remove ${site.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Check History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B3A]/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-6 shadow-card-hover">
            <div className="flex items-center justify-between border-b border-[#E3E9ED] pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#172B3A]">
                  Check History — {historyTarget.name}
                </h3>
                <p className="text-xs text-[#718096]">{historyTarget.url}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="rounded-lg p-1 text-[#718096] hover:bg-[#F4F7F8] hover:text-[#172B3A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-y-auto">
              {historyLoading ? (
                <p className="py-8 text-center text-xs text-[#718096]">
                  Loading history...
                </p>
              ) : historyRows.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#718096]">
                  No check history recorded yet.
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E3E9ED] text-[#718096]">
                    <tr>
                      <th className="py-2 font-semibold">Timestamp</th>
                      <th className="py-2 font-semibold">Result</th>
                      <th className="py-2 font-semibold">HTTP</th>
                      <th className="py-2 font-semibold">Latency</th>
                      <th className="py-2 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E9ED]">
                    {historyRows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 text-[#718096]">
                          {new Date(row.checked_at).toLocaleString()}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge
                            label={row.is_online ? "Online" : "Offline"}
                            variant={row.is_online ? "success" : "error"}
                          />
                        </td>
                        <td className="py-2.5 font-mono text-[#172B3A]">
                          {row.status_code ?? "—"}
                        </td>
                        <td className="py-2.5 font-mono text-[#172B3A]">
                          {row.response_time_ms != null
                            ? `${row.response_time_ms} ms`
                            : "—"}
                        </td>
                        <td className="py-2.5 text-[#718096]">
                          {row.checked_by}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      <AddWebsiteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddWebsite}
      />
    </div>
  );
}
