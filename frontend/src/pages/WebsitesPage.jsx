import React, { useState } from "react";
import { ExternalLink, Globe, Plus, Trash2 } from "lucide-react";
import AddWebsiteModal from "../components/dashboard/AddWebsiteModal";
import StatusBadge from "../components/common/StatusBadge";
import { INITIAL_DEMO_WEBSITES } from "../utils/demoData";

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
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-[#172B3A]">
            Monitored Websites
          </h2>
          <p className="mt-1 text-xs text-[#718096]">
            Register target URLs for availability and response-time tracking.
            Active HTTP checks will be enabled in Week 2.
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

      <div className="overflow-hidden rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E3E9ED] bg-[#F4F7F8] text-xs uppercase tracking-wider text-[#718096]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Website Name</th>
                <th className="px-5 py-3.5 font-semibold">URL</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E9ED]">
              {websites.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-12 text-center text-sm text-[#718096]"
                  >
                    No websites registered yet. Click &ldquo;Add Website&rdquo;
                    to add one.
                  </td>
                </tr>
              ) : (
                websites.map((site) => (
                  <tr
                    key={site.id}
                    className="transition-colors duration-150 hover:bg-[#F4F7F8]/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
                          <Globe className="h-4 w-4" />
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
                      <StatusBadge label={site.status} variant="neutral" />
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
                ))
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

