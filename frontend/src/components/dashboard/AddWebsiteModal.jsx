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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B3A]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-website-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-6 shadow-card-hover">
        <div className="flex items-center justify-between border-b border-[#E3E9ED] pb-3">
          <h2
            id="add-website-title"
            className="text-base font-semibold text-[#172B3A]"
          >
            Add Monitoring Target
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-[#718096] transition-colors hover:bg-[#F4F7F8] hover:text-[#172B3A]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {submitError && (
            <div className="rounded-[10px] border border-[#D95757]/30 bg-[#D95757]/10 p-3 text-xs text-[#D95757]">
              {submitError}
            </div>
          )}

          <div>
            <label
              htmlFor="target-type"
              className="block text-xs font-medium text-[#172B3A]"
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
              className="mt-1.5 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-sm text-[#172B3A] transition-colors focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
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
              className="block text-xs font-medium text-[#172B3A]"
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
              className="mt-1.5 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-sm text-[#172B3A] placeholder-[#718096] transition-colors focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-[#D95757]">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="website-url"
              className="block text-xs font-medium text-[#172B3A]"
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
              className="mt-1.5 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-sm text-[#172B3A] placeholder-[#718096] transition-colors focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.url && (
              <p className="mt-1 text-xs text-[#D95757]">{errors.url}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="check-interval"
              className="block text-xs font-medium text-[#172B3A]"
            >
              Monitoring Interval
            </label>
            <select
              id="check-interval"
              value={intervalSeconds}
              onChange={(e) => setIntervalSeconds(Number(e.target.value))}
              className="mt-1.5 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-sm text-[#172B3A] transition-colors focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.intervalSeconds && (
              <p className="mt-1 text-xs text-[#D95757]">
                {errors.intervalSeconds}
              </p>
            )}
          </div>

          {isLocalTarget && (
            <div className="flex items-start gap-2.5 rounded-[10px] border border-[#E5A33D]/30 bg-[#E5A33D]/10 p-3 text-xs text-[#172B3A]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F]" />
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
              className="rounded-[10px] border border-[#E3E9ED] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#718096] transition-colors hover:bg-[#F4F7F8] hover:text-[#172B3A] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[10px] bg-[#087E8B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#066873] disabled:opacity-60"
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
