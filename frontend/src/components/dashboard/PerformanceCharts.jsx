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
  backgroundColor: "#FFFFFF",
  border: "1px solid #E3E9ED",
  borderRadius: "10px",
  color: "#172B3A",
  fontSize: "12px",
  boxShadow: "0 4px 12px -2px rgba(23, 43, 58, 0.08)",
};

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#172B3A]">{title}</h3>
          <p className="text-xs text-[#718096]">{subtitle}</p>
        </div>
        <DemoBadge label="Demo Data" />
      </div>
      <div className="h-60 w-full">{children}</div>
    </div>
  );
}

export function WebsitePerformanceCharts() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard
        title="Website Response Time"
        subtitle="Sample HTTP latency trend (ms)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={DEMO_RESPONSE_TIME_DATA}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E3E9ED"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#718096"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: "#E3E9ED" }}
            />
            <YAxis
              stroke="#718096"
              fontSize={12}
              unit="ms"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line
              type="monotone"
              dataKey="ms"
              stroke="#087E8B"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: "#087E8B", strokeWidth: 0 }}
              activeDot={{ r: 5, fill: "#087E8B" }}
              name="Latency (ms)"
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Website Availability History"
        subtitle="Seven-day uptime history (%)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DEMO_AVAILABILITY_DATA}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E3E9ED"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              stroke="#718096"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: "#E3E9ED" }}
            />
            <YAxis
              domain={[98, 100]}
              stroke="#718096"
              fontSize={12}
              unit="%"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value) => [`${value}%`, "Uptime"]}
            />
            <Bar
              dataKey="uptime"
              fill="#159B72"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
              name="Uptime (%)"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export function ProfilerPerformanceCharts() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard
        title="Python Process CPU Usage"
        subtitle="Sample CPU utilization (%)"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={DEMO_CPU_DATA}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E3E9ED"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#718096"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: "#E3E9ED" }}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#718096"
              fontSize={12}
              unit="%"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="cpu"
              stroke="#4C9FAD"
              fill="#4C9FAD"
              fillOpacity={0.14}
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
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E3E9ED"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#718096"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: "#E3E9ED" }}
            />
            <YAxis
              stroke="#718096"
              fontSize={12}
              unit="MB"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="mb"
              stroke="#087E8B"
              fill="#087E8B"
              fillOpacity={0.12}
              strokeWidth={2}
              name="Memory (MB)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export default function PerformanceCharts() {
  return (
    <div className="space-y-6">
      <WebsitePerformanceCharts />
      <ProfilerPerformanceCharts />
    </div>
  );
}
