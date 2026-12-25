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

const TOOLTIP_STYLE = {
  backgroundColor: "#1D2B40",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: "10px",
  color: "#E5ECF5",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.55)",
};

function EmptyChartState({ message = "No data available yet." }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-[10px] border border-dashed border-white/[0.08] bg-[#0B1221] p-4 text-center">
      <p className="text-xs font-medium text-[#8E9FB8]">{message}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#E5ECF5]">{title}</h3>
        <p className="text-xs text-[#8E9FB8]">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export function WebsitePerformanceCharts({
  responseTimeSeries = [],
  availabilityHistory = [],
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard
        title="Website Response Time"
        subtitle="Measured HTTP latency across recent checks (ms)"
      >
        {responseTimeSeries.length === 0 ? (
          <EmptyChartState />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={responseTimeSeries}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: "#1E293B" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  unit="ms"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="ms"
                  stroke="#648CFF"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#648CFF", strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: "#93B1FF" }}
                  name="Latency (ms)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Website Availability History"
        subtitle="Daily uptime percentage from recorded checks (%)"
      >
        {availabilityHistory.length === 0 ? (
          <EmptyChartState />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={availabilityHistory}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: "#1E293B" }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#94A3B8"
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
                  fill="#45D6C5"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  name="Uptime (%)"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  );
}

export function ProfilerPerformanceCharts({ agentMetrics = [] }) {
  const chartData = agentMetrics.map((m) => ({
    time: new Date(m.recorded_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    cpu: m.cpu_percent,
    mb: m.memory_mb,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard
        title="Python Process CPU Usage"
        subtitle="Measured CPU utilization from connected agent (%)"
      >
        {chartData.length === 0 ? (
          <EmptyChartState message="No data available yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: "#1E293B" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  unit="%"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="cpu"
                  stroke="#648CFF"
                  fill="#648CFF"
                  fillOpacity={0.18}
                  strokeWidth={2}
                  name="CPU (%)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Python Process Memory Usage"
        subtitle="Measured RSS memory footprint from connected agent (MB)"
      >
        {chartData.length === 0 ? (
          <EmptyChartState message="No data available yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1E293B"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: "#1E293B" }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  unit="MB"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="mb"
                  stroke="#A78BFA"
                  fill="#A78BFA"
                  fillOpacity={0.18}
                  strokeWidth={2}
                  name="Memory (MB)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
