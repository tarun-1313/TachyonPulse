import React from "react";
import { Cpu, HardDrive, Server, Terminal, WifiOff } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import StatusBadge from "../components/common/StatusBadge";

export default function PythonProfilerPage() {
  return (
    <div className="space-y-6">
      {/* Header & Connection Status */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#263244] bg-[#151D2B] p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-400 ring-1 ring-purple-500/30">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-white">
                Python Application Profiler
              </h2>
              <DemoBadge label="Coming Soon" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              In upcoming stages, a lightweight TachyonPulse Python agent will
              run alongside your services to stream CPU, memory, event-loop lag,
              and stack samples.
            </p>
          </div>
        </div>

        <StatusBadge label="Not Connected" variant="warning" />
      </div>

      {/* Agent Connection & Process Info */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Agent Connection Status
            </h3>
            <WifiOff className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-4 rounded-lg border border-dashed border-[#263244] bg-[#0B0F19] p-6 text-center">
            <p className="text-sm font-medium text-slate-200">
              No Python Agent Connected
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Agent telemetry ingestion is scheduled for future development
              weeks.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Process Information
            </h3>
            <Server className="h-4 w-4 text-slate-400" />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3">
              <dt className="text-slate-400">Process ID (PID)</dt>
              <dd className="mt-1 font-mono text-slate-200">— (Not Connected)</dd>
            </div>
            <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3">
              <dt className="text-slate-400">Python Runtime</dt>
              <dd className="mt-1 font-mono text-slate-200">— (Not Connected)</dd>
            </div>
            <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3">
              <dt className="text-slate-400">Event Loop Lag</dt>
              <dd className="mt-1 font-mono text-slate-200">— (Coming Soon)</dd>
            </div>
            <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3">
              <dt className="text-slate-400">Active Threads</dt>
              <dd className="mt-1 font-mono text-slate-200">— (Coming Soon)</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* CPU & Memory Chart Placeholders */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              CPU Usage Timeline
            </h3>
            <DemoBadge label="Coming Soon" />
          </div>
          <div className="mt-4 flex h-48 items-center justify-center rounded-lg border border-dashed border-[#263244] bg-[#0B0F19] p-4 text-center">
            <div>
              <Cpu className="mx-auto h-6 w-6 text-slate-500" />
              <p className="mt-2 text-xs text-slate-400">
                Real-time CPU profiling chart will appear here once a Python
                agent connects.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Memory Usage Timeline
            </h3>
            <DemoBadge label="Coming Soon" />
          </div>
          <div className="mt-4 flex h-48 items-center justify-center rounded-lg border border-dashed border-[#263244] bg-[#0B0F19] p-4 text-center">
            <div>
              <HardDrive className="mx-auto h-6 w-6 text-slate-500" />
              <p className="mt-2 text-xs text-slate-400">
                RSS / heap memory allocation chart will appear here once a Python
                agent connects.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Installation Instructions Placeholder */}
      <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">
            Agent Installation Instructions (Preview)
          </h3>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          In a future release, you will install and attach the TachyonPulse
          agent alongside your Python service:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-[#263244] bg-[#0B0F19] p-4 text-xs text-slate-300">
          {`# Planned future workflow (not yet released in Week 1)\npip install tachyonpulse-agent\ntachyonpulse-agent --project my-app --backend http://localhost:8000`}
        </pre>
      </div>
    </div>
  );
}
