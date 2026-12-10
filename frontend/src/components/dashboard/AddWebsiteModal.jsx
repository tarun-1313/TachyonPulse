import React, { useState } from "react";
import { X } from "lucide-react";
import { validateWebsiteInput } from "../../utils/urlValidator";

export default function AddWebsiteModal({ isOpen, onClose, onAdd }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateWebsiteInput({ name, url });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    onAdd({
      id: `web-${Date.now()}`,
      name: name.trim(),
      url: url.trim(),
      status: "Not Monitored Yet",
      addedAt: "Added just now (local state)",
    });

    setName("");
    setUrl("");
    setErrors({});
    onClose();
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-website-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#263244] bg-[#151D2B] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#263244] pb-3">
          <h2
            id="add-website-title"
            className="text-base font-semibold text-white"
          >
            Add Website
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label
              htmlFor="website-name"
              className="block text-xs font-medium text-slate-300"
            >
              Website Name
            </label>
            <input
              id="website-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
              }}
              placeholder="e.g., Production API"
              className="mt-1.5 w-full rounded-lg border border-[#263244] bg-[#0B0F19] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-400">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="website-url"
              className="block text-xs font-medium text-slate-300"
            >
              Website URL
            </label>
            <input
              id="website-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (errors.url) setErrors((prev) => ({ ...prev, url: "" }));
              }}
              placeholder="https://example.com"
              className="mt-1.5 w-full rounded-lg border border-[#263244] bg-[#0B0F19] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {errors.url && (
              <p className="mt-1 text-xs text-rose-400">{errors.url}</p>
            )}
          </div>

          <p className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3 text-xs text-slate-400">
            Week 1 Note: Websites are stored in temporary frontend state.
            Backend persistence and active uptime checks will be enabled in Week
            2.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-[#263244] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
            >
              Save Website
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
