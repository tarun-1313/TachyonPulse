import React, { useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import {
  INTERVAL_OPTIONS,
  TARGET_TYPE_LABELS,
  TARGET_TYPES,
  validateWebsiteInput,
} from "../../utils/urlValidator";

const URL_PLACEHOLDERS = {
  [TARGET_TYPES.PUBLIC]: "https://example.com",
  [TARGET_TYPES.LOCALHOST]: "http://localhost:3000",
  [TARGET_TYPES.LOCAL_NETWORK]: "http://192.168.1.50:8000",
};

export default function AddWebsiteModal({ isOpen, onClose, onAdd }) {
  const [name, setName] = useState("");
  const [targetType, setTargetType] = useState(TARGET_TYPES.PUBLIC);
  const [url, setUrl] = useState("");
  const [intervalSeconds, setIntervalSeconds] = useState(60);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const isLocalTarget =
    targetType === TARGET_TYPES.LOCALHOST ||
    targetType === TARGET_TYPES.LOCAL_NETWORK;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const validation = validateWebsiteInput({
      name,
      url,
      targetType,
      intervalSeconds,
    });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      await onAdd({
        name: name.trim(),
        url: url.trim(),
        target_type: targetType,
        interval_seconds: Number(intervalSeconds),
      });
      setName("");
      setUrl("");
      setTargetType(TARGET_TYPES.PUBLIC);
      setIntervalSeconds(60);
      setErrors({});
      onClose();
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to register monitoring target.";
      setSubmitError(
        typeof detail === "string" ? detail : JSON.stringify(detail)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setErrors({});
    setSubmitError("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-website-title"
    >
      <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#111C2D] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
          <h2
            id="add-website-title"
            className="text-base font-semibold text-[#E5ECF5]"
          >
            Add Monitoring Target
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-[#8E9FB8] transition-colors hover:bg-[#1D2B40] hover:text-[#E5ECF5]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {submitError && (
            <div className="rounded-[10px] border border-[#F16D83]/30 bg-[#F16D83]/10 p-3 text-xs text-[#F16D83]">
              {submitError}
            </div>
          )}

          <div>
            <label
              htmlFor="target-type"
              className="block text-xs font-medium text-[#E5ECF5]"
            >
              Target Type
            </label>
            <select
              id="target-type"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value);
                if (errors.url) setErrors((prev) => ({ ...prev, url: "" }));
              }}
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-sm text-[#E5ECF5] transition-colors focus:border-[#45D6C5] focus:outline-none"
            >
              <option value={TARGET_TYPES.PUBLIC}>
                {TARGET_TYPE_LABELS[TARGET_TYPES.PUBLIC]}
              </option>
              <option value={TARGET_TYPES.LOCALHOST}>
                {TARGET_TYPE_LABELS[TARGET_TYPES.LOCALHOST]}
              </option>
              <option value={TARGET_TYPES.LOCAL_NETWORK}>
                {TARGET_TYPE_LABELS[TARGET_TYPES.LOCAL_NETWORK]}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="website-name"
              className="block text-xs font-medium text-[#E5ECF5]"
            >
              Target Name
            </label>
            <input
              id="website-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
              }}
              placeholder={
                isLocalTarget ? "e.g., Local FastAPI App" : "e.g., Python.org"
              }
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-sm text-[#E5ECF5] placeholder-[#6F829E] transition-colors focus:border-[#45D6C5] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-[#F16D83]">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="website-url"
              className="block text-xs font-medium text-[#E5ECF5]"
            >
              Target URL
            </label>
            <input
              id="website-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (errors.url) setErrors((prev) => ({ ...prev, url: "" }));
              }}
              placeholder={URL_PLACEHOLDERS[targetType]}
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-sm text-[#E5ECF5] placeholder-[#6F829E] transition-colors focus:border-[#45D6C5] focus:outline-none"
            />
            {errors.url && (
              <p className="mt-1 text-xs text-[#F16D83]">{errors.url}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="check-interval"
              className="block text-xs font-medium text-[#E5ECF5]"
            >
              Monitoring Interval
            </label>
            <select
              id="check-interval"
              value={intervalSeconds}
              onChange={(e) => setIntervalSeconds(Number(e.target.value))}
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-sm text-[#E5ECF5] transition-colors focus:border-[#45D6C5] focus:outline-none"
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.intervalSeconds && (
              <p className="mt-1 text-xs text-[#F16D83]">
                {errors.intervalSeconds}
              </p>
            )}
          </div>

          {isLocalTarget && (
            <div className="flex items-start gap-2.5 rounded-[10px] border border-[#F5B85B]/25 bg-[#F5B85B]/10 p-3 text-xs text-[#E5ECF5]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B85B]" />
              <p className="leading-relaxed">
                <strong>Local Agent Required:</strong> Localhost and local
                network URLs are checked by the authenticated local agent on
                your machine, never directly by the cloud backend.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-4 py-2 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[10px] bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] transition-colors hover:bg-[#5DE0D1] disabled:opacity-60"
            >
              {submitting
                ? isLocalTarget
                  ? "Saving..."
                  : "Saving & Checking..."
                : "Save Target"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
