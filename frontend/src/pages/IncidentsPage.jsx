import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { apmService } from "../services/api";

const STATUS_BADGE = {
  open: "bg-[#F16D83]/15 text-[#F16D83]",
  acknowledged: "bg-[#F5B85B]/15 text-[#F5B85B]",
  resolved: "bg-[#45D6C5]/15 text-[#45D6C5]",
  suppressed: "bg-[#8D9CB5]/15 text-[#8D9CB5]",
};

export default function IncidentsPage({ searchQuery = "" }) {
  const [activeTab, setActiveTab] = useState("incidents");
  const [incidents, setIncidents] = useState([]);
  const [rules, setRules] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [noteInputs, setNoteInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // New rule form
  const [ruleForm, setRuleForm] = useState({
    name: "",
    metric: "cpu_percent",
    operator: "gt",
    threshold: 85,
    severity: "warning",
    notify_in_app: true,
    notify_email: false,
    notify_webhook: false,
  });

  const loadData = useCallback(async () => {
    try {
      setError("");
      const [incData, ruleData] = await Promise.all([
        apmService.listIncidents(statusFilter === "all" ? null : statusFilter),
        apmService.listAlertRules(),
      ]);
      setIncidents(incData || []);
      setRules(ruleData || []);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to load incidents");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleIncidentStatus = async (incidentId, status) => {
    try {
      await apmService.updateIncidentStatus(incidentId, { status, actor: "developer" });
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to update incident");
    }
  };

  const handleAddNote = async (incidentId) => {
    const msg = (noteInputs[incidentId] || "").trim();
    if (!msg) return;
    try {
      await apmService.addIncidentNote(incidentId, { actor: "developer", message: msg });
      setNoteInputs((prev) => ({ ...prev, [incidentId]: "" }));
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to add note");
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleForm.name.trim()) return;
    try {
      await apmService.createAlertRule({
        ...ruleForm,
        threshold: Number(ruleForm.threshold),
      });
      setRuleForm((prev) => ({ ...prev, name: "" }));
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to create rule");
    }
  };

  const handleToggleRule = async (rule) => {
    try {
      await apmService.updateAlertRule(rule.id, { enabled: !rule.enabled });
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to update rule");
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await apmService.deleteAlertRule(ruleId);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to delete rule");
    }
  };

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.affected_app.toLowerCase().includes(q) ||
        i.triggered_metric.toLowerCase().includes(q)
    );
  }, [incidents, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5B85B]/15 text-[#F5B85B]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#E5ECF5]">
              Intelligent Alerts & Incident Management
            </h2>
            <p className="text-xs text-[#8D9CB5]">
              Threshold rules, deduplicated incidents, lifecycle transitions, and investigation timelines.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("incidents")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              activeTab === "incidents"
                ? "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/40"
                : "bg-[#1D2B40] text-[#8D9CB5]"
            }`}
          >
            Incidents ({incidents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rules")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              activeTab === "rules"
                ? "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/40"
                : "bg-[#1D2B40] text-[#8D9CB5]"
            }`}
          >
            Alert Rules ({rules.length})
          </button>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 px-4 py-3 text-sm text-[#F16D83]">
          {error}
        </div>
      )}

      {activeTab === "incidents" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["all", "open", "acknowledged", "resolved", "suppressed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                  statusFilter === st
                    ? "bg-[#648CFF]/20 text-[#648CFF] ring-1 ring-[#648CFF]/40"
                    : "bg-[#111C2D] text-[#8D9CB5] hover:text-[#E5ECF5]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-10 text-center text-sm text-[#8D9CB5]">
              Loading incidents...
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-10 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-[#45D6C5]" />
              <p className="text-sm font-medium text-[#E5ECF5]">No incidents found</p>
              <p className="mt-1 text-xs text-[#8D9CB5]">
                Incidents are created automatically when live telemetry breaches an enabled alert rule.
              </p>
            </div>
          ) : (
            filteredIncidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          STATUS_BADGE[inc.status] || STATUS_BADGE.open
                        }`}
                      >
                        {inc.status}
                      </span>
                      <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-xs text-[#E5ECF5]">
                        {inc.affected_app}
                      </span>
                      <span className="text-xs text-[#8D9CB5]">
                        {inc.triggered_metric}: {inc.metric_value} · {inc.occurrence_count}x
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-[#E5ECF5]">
                      {inc.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#8D9CB5]">{inc.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {inc.status !== "acknowledged" && inc.status !== "resolved" && (
                      <button
                        type="button"
                        onClick={() => handleIncidentStatus(inc.id, "acknowledged")}
                        className="rounded-lg bg-[#F5B85B]/15 px-3 py-1.5 text-xs font-medium text-[#F5B85B] hover:bg-[#F5B85B]/25"
                      >
                        Acknowledge
                      </button>
                    )}
                    {inc.status !== "resolved" && (
                      <button
                        type="button"
                        onClick={() => handleIncidentStatus(inc.id, "resolved")}
                        className="rounded-lg bg-[#45D6C5]/15 px-3 py-1.5 text-xs font-medium text-[#45D6C5] hover:bg-[#45D6C5]/25"
                      >
                        Resolve
                      </button>
                    )}
                    {inc.status !== "suppressed" && inc.status !== "resolved" && (
                      <button
                        type="button"
                        onClick={() => handleIncidentStatus(inc.id, "suppressed")}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#8D9CB5] hover:text-[#E5ECF5]"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Suppress
                      </button>
                    )}
                  </div>
                </div>

                {/* Timeline & Note Input */}
                <div className="mt-4 border-t border-white/[0.06] pt-3">
                  {inc.events?.length > 0 && (
                    <div className="mb-3 space-y-1.5">
                      {inc.events.slice(-4).map((ev) => (
                        <div key={ev.id} className="text-xs text-[#8D9CB5]">
                          <span className="font-medium text-[#E5ECF5]">{ev.actor}</span>:{" "}
                          {ev.message}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteInputs[inc.id] || ""}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [inc.id]: e.target.value }))
                      }
                      placeholder="Add investigation note..."
                      className="flex-1 rounded-lg border border-white/[0.08] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5] placeholder-[#718096] focus:border-[#45D6C5] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddNote(inc.id)}
                      className="rounded-lg bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:bg-[#243550]"
                    >
                      Add Note
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Create Alert Rule */}
          <form
            onSubmit={handleCreateRule}
            className="space-y-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5"
          >
            <h3 className="text-sm font-semibold text-[#E5ECF5]">Create Alert Rule</h3>
            <div>
              <label className="mb-1 block text-xs text-[#8D9CB5]">Rule Name</label>
              <input
                type="text"
                required
                value={ruleForm.name}
                onChange={(e) => setRuleForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. High Response Latency"
                className="w-full rounded-lg border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#8D9CB5]">Metric</label>
                <select
                  value={ruleForm.metric}
                  onChange={(e) => setRuleForm((p) => ({ ...p, metric: e.target.value }))}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#080D18] px-2.5 py-2 text-xs text-[#E5ECF5]"
                >
                  <option value="cpu_percent">cpu_percent</option>
                  <option value="memory_mb">memory_mb</option>
                  <option value="response_time_ms">response_time_ms</option>
                  <option value="event_loop_delay_ms">event_loop_delay_ms</option>
                  <option value="error_rate_pct">error_rate_pct</option>
                  <option value="blocking_calls">blocking_calls</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#8D9CB5]">Threshold</label>
                <input
                  type="number"
                  step="any"
                  value={ruleForm.threshold}
                  onChange={(e) =>
                    setRuleForm((p) => ({ ...p, threshold: e.target.value }))
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#8D9CB5]">Severity</label>
              <select
                value={ruleForm.severity}
                onChange={(e) => setRuleForm((p) => ({ ...p, severity: e.target.value }))}
                className="w-full rounded-lg border border-white/[0.08] bg-[#080D18] px-2.5 py-2 text-xs text-[#E5ECF5]"
              >
                <option value="warning">warning</option>
                <option value="critical">critical</option>
                <option value="info">info</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] hover:bg-[#5ce0d0]"
            >
              <Plus className="h-4 w-4" />
              Save Alert Rule
            </button>
          </form>

          {/* Existing Rules */}
          <div className="space-y-3 lg:col-span-2">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#E5ECF5]">{rule.name}</span>
                    <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-[11px] text-[#648CFF]">
                      {rule.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#8D9CB5]">
                    {rule.metric} {rule.operator} {rule.threshold} · window {rule.evaluation_seconds}s
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleRule(rule)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      rule.enabled
                        ? "bg-[#45D6C5]/15 text-[#45D6C5]"
                        : "bg-[#1D2B40] text-[#8D9CB5]"
                    }`}
                  >
                    {rule.enabled ? "Enabled" : "Disabled"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="rounded-lg bg-[#1D2B40] p-1.5 text-[#8D9CB5] hover:text-[#F16D83]"
                    title="Delete rule"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
