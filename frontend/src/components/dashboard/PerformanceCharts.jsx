import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DemoBadge from "../common/DemoBadge";
import {
  DEMO_AVAILABILITY_DATA,
  DEMO_CPU_DATA,
  DEMO_MEMORY_DATA,
  DEMO_RESPONSE_TIME_DATA,
} from "../../utils/demoData";

const TOOLTIP_STYLE = {
  backgroundColor: "#111827",
  border: "1px solid #263244",
  borderRadius: "8px",
  color: "#F1F5F9",
  fontSize: "12px",
};

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-5">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <DemoBadge label="Sample Data" />
      </div>
      <div className="h-56 w-full">{children}</div>
    </div>
  );
}

export default function PerformanceCharts() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <ChartCard
        title="Website Response Time"
        subtitle="Sample HTTP latency trend (ms)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={DEMO_RESPONSE_TIME_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="#263244" />
            <XAxis dataKey="time" stroke="#94A3B8" fontSize={12} />
            <YAxis stroke="#94A3B8" fontSize={12} unit="ms" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line
              type="monotone"
              dataKey="ms"
              stroke="#3B82F6"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#3B82F6" }}
              name="Latency (ms)"
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Website Availability History"
        subtitle="Sample 7-day uptime percentage (%)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DEMO_AVAILABILITY_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="#263244" />
            <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
            <YAxis domain={[98, 100]} stroke="#94A3B8" fontSize={12} unit="%" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar
              dataKey="uptime"
              fill="#10B981"
              radius={[4, 4, 0, 0]}
              name="Uptime (%)"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Python Process CPU Usage"
        subtitle="Sample CPU utilization (%)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={DEMO_CPU_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="#263244" />
            <XAxis dataKey="time" stroke="#94A3B8" fontSize={12} />
            <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} unit="%" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="cpu"
              stroke="#A855F7"
              fill="#A855F7"
              fillOpacity={0.2}
              strokeWidth={2}
              name="CPU (%)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Python Process Memory Usage"
        subtitle="Sample RSS memory footprint (MB)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={DEMO_MEMORY_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="#263244" />
            <XAxis dataKey="time" stroke="#94A3B8" fontSize={12} />
            <YAxis stroke="#94A3B8" fontSize={12} unit="MB" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="mb"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.2}
              strokeWidth={2}
              name="Memory (MB)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
