import React from "react";
import { Cpu, HardDrive, Server, Terminal, WifiOff } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import StatusBadge from "../components/common/StatusBadge";

export default function PythonProfilerPage() {
  return (
    <div className="space-y-6">
      {/* Header & Connection Status */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#172B3A]">
                Python Application Profiler
              </h2>
              <DemoBadge label="Coming Soon" />
            </div>
            <p className="mt-1 text-xs text-[#718096]">
              In upcoming stages, a lightweight TachyonPulse Python agent will
              run alongside your services to stream CPU, memory, event-loop lag,
              and stack samples.
            </p>
          </div>
        </div>

        <StatusBadge label="Not Connected" variant="warning" />
      </div>

      {/* Agent Connection & Process Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#172B3A]">
              Agent Connection Status
            </h3>
            <WifiOff className="h-4 w-4 text-[#718096]" />
          </div>
          <div className="mt-4 rounded-xl border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-6 text-center">
            <p className="text-sm font-medium text-[#172B3A]">
              No Python Agent Connected
            </p>
            <p className="mt-1 text-xs text-[#718096]">
              Agent telemetry ingestion is scheduled for future development
              weeks.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#172B3A]">
              Process Information
            </h3>
            <Server className="h-4 w-4 text-[#718096]" />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-3">
              <dt className="text-[#718096]">Process ID (PID)</dt>
              <dd className="mt-1 font-mono font-medium text-[#172B3A]">
                — (Not Connected)
              </dd>
            </div>
            <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-3">
              <dt className="text-[#718096]">Python Runtime</dt>
              <dd className="mt-1 font-mono font-medium text-[#172B3A]">
                — (Not Connected)
              </dd>
            </div>
            <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-3">
              <dt className="text-[#718096]">Event Loop Lag</dt>
              <dd className="mt-1 font-mono font-medium text-[#172B3A]">
                — (Coming Soon)
              </dd>
            </div>
            <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-3">
              <dt className="text-[#718096]">Active Threads</dt>
              <dd className="mt-1 font-mono font-medium text-[#172B3A]">
                — (Coming Soon)
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* CPU & Memory Chart Placeholders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#172B3A]">
              CPU Usage Timeline
            </h3>
            <DemoBadge label="Coming Soon" />
          </div>
          <div className="mt-4 flex h-48 items-center justify-center rounded-xl border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-4 text-center">
            <div>
              <Cpu className="mx-auto h-6 w-6 text-[#4C9FAD]" />
              <p className="mt-2 text-xs text-[#718096]">
                Real-time CPU profiling chart will appear here once a Python
                agent connects.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#172B3A]">
              Memory Usage Timeline
            </h3>
            <DemoBadge label="Coming Soon" />
          </div>
          <div className="mt-4 flex h-48 items-center justify-center rounded-xl border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-4 text-center">
            <div>
              <HardDrive className="mx-auto h-6 w-6 text-[#087E8B]" />
              <p className="mt-2 text-xs text-[#718096]">
                RSS / heap memory allocation chart will appear here once a Python
                agent connects.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Installation Instructions Placeholder */}
      <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#087E8B]" />
          <h3 className="text-sm font-semibold text-[#172B3A]">
            Agent Installation Instructions (Preview)
          </h3>
        </div>
        <p className="mt-2 text-xs text-[#718096]">
          In a future release, you will install and attach the TachyonPulse
          agent alongside your Python service:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-4 font-mono text-xs text-[#172B3A]">
          {`# Planned future workflow (not yet released in Week 1)\npip install tachyonpulse-agent\ntachyonpulse-agent --project my-app --backend http://localhost:8000`}
        </pre>
      </div>
    </div>
  );
}
