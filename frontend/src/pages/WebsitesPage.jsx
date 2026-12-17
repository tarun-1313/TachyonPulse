import React, { useState } from "react";
import { ExternalLink, Globe, Plus, Trash2 } from "lucide-react";
import AddWebsiteModal from "../components/dashboard/AddWebsiteModal";
import StatusBadge from "../components/common/StatusBadge";
import { INITIAL_DEMO_WEBSITES } from "../utils/demoData";

export default function WebsitesPage() {
  const [websites, setWebsites] = useState(INITIAL_DEMO_WEBSITES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const handleAddWebsite = (newWebsite) => {
    const newUrl = newWebsite.url
      .trim()
      .replace(/\/+$/, "")
      .toLowerCase();

    const alreadyExists = websites.some(
      (site) =>
        site.url.trim().replace(/\/+$/, "").toLowerCase() === newUrl
    );

    if (alreadyExists) {
      alert("Website already exists!");
      return;
    }

    setWebsites((prev) => [newWebsite, ...prev]);

    alert("Website added successfully!");
  };

  const handleRemoveWebsite = (id) => {
    setWebsites((prev) => prev.filter((site) => site.id !== id));
  };

  const filteredWebsites = websites.filter((site) => {
    const matchesSearch =
      site.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      site.url.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || site.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#263244] bg-[#151D2B] p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-white">
            Monitored Websites
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Register target URLs for availability and response-time tracking.
            Active HTTP checks will be enabled in Week 2.
          </p>
          <input
            type="text"
            placeholder="Search websites..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border rounded-lg px-4 py-2"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border rounded-lg px-4 py-2 mt-3"
          >
            <option value="All">All Status</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Not Monitored">Not Monitored</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-500 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Website
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#263244] bg-[#151D2B]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#263244] bg-[#111827] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Website Name</th>
                <th className="px-5 py-3.5 font-medium">URL</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263244]">
              {filteredWebsites.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-sm text-slate-400"
                  >
                    No websites registered yet. Click &ldquo;Add Website&rdquo;
                    to add one.
                  </td>
                </tr>
              ) : (
                filteredWebsites.map((site) => (
                  <tr
                    key={site.id}
                    className="transition-colors hover:bg-[#111827]/50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                          <Globe className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{site.name}</p>
                          <p className="text-[11px] text-slate-500">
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
                        className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:underline"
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
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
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