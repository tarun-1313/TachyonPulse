import React, { useState } from "react";
import {
  Clock,
  ExternalLink,
  Globe,
  Laptop,
  Network,
  Plus,
  Trash2,
  WifiOff,
} from "lucide-react";
import AddWebsiteModal from "../components/dashboard/AddWebsiteModal";
import DemoBadge from "../components/common/DemoBadge";
import StatusBadge from "../components/common/StatusBadge";
import {
  DEMO_LOCAL_AGENT_STATUS,
  INITIAL_DEMO_WEBSITES,
} from "../utils/demoData";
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

export default function WebsitesPage() {
  const [websites, setWebsites] = useState(INITIAL_DEMO_WEBSITES);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddWebsite = (newWebsite) => {
    setWebsites((prev) => [newWebsite, ...prev]);
  };

  const handleRemoveWebsite = (id) => {
    setWebsites((prev) => prev.filter((site) => site.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Local Monitoring Agent Status Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-4 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E5A33D]/15 text-[#B7791F]">
            <WifiOff className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#172B3A]">
                Local Monitoring Agent
              </h3>
              <StatusBadge
                label={DEMO_LOCAL_AGENT_STATUS.statusLabel}
                variant="warning"
              />
              <DemoBadge label={DEMO_LOCAL_AGENT_STATUS.mode} />
            </div>
            <p className="mt-1 text-xs text-[#718096]">
              {DEMO_LOCAL_AGENT_STATUS.detail}{" "}
              <span className="font-medium text-[#172B3A]">
                Local Agent Offline
              </span>{" "}
              indicates the agent is unreachable, which is distinct from an
              application monitoring failure.
            </p>
          </div>
        </div>
      </div>

      {/* Header & Add Action */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-[#172B3A]">
            Monitoring Targets (Public &amp; Local)
          </h2>
          <p className="mt-1 text-xs text-[#718096]">
            Register public websites, localhost dev servers, and local network
            services. Active checks &amp; PostgreSQL history arrive in Week 2+.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-[10px] bg-[#087E8B] px-4 py-2 text-xs font-medium text-white shadow-card transition-colors duration-150 hover:bg-[#066873] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Website
        </button>
      </div>

      {/* Unified Targets Table */}
      <div className="overflow-hidden rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E3E9ED] bg-[#F4F7F8] text-xs uppercase tracking-wider text-[#718096]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Target Name</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold">URL</th>
                <th className="px-5 py-3.5 font-semibold">Interval</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E9ED]">
              {websites.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-[#718096]"
                  >
                    No monitoring targets registered yet. Click &ldquo;Add
                    Website&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                websites.map((site) => {
                  const typeKey = site.targetType || TARGET_TYPES.PUBLIC;
                  const TypeIcon = TARGET_ICON[typeKey] || Globe;
                  const isLocal = typeKey !== TARGET_TYPES.PUBLIC;

                  return (
                    <tr
                      key={site.id}
                      className="transition-colors duration-150 hover:bg-[#F4F7F8]/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
                            <TypeIcon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-[#172B3A]">
                              {site.name}
                            </p>
                            <p className="text-[11px] text-[#718096]">
                              {site.addedAt}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          label={TARGET_TYPE_LABELS[typeKey] || "Public Website"}
                          variant={isLocal ? "info" : "neutral"}
                        />
                      </td>
                      <td className="px-5 py-4">
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#087E8B] hover:underline"
                        >
                          <span>{site.url}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-xs text-[#718096]">
                          <Clock className="h-3.5 w-3.5" />
                          {formatInterval(site.intervalSeconds)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          label={site.status}
                          variant={isLocal ? "warning" : "neutral"}
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveWebsite(site.id)}
                          className="rounded-lg p-1.5 text-[#718096] transition-colors hover:bg-[#D95757]/10 hover:text-[#D95757]"
                          aria-label={`Remove ${site.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddWebsiteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddWebsite}
      />
    </div>
  );
}
