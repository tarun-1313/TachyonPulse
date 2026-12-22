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
  backgroundColor: "#0D1526",
  border: "1px solid #1E293B",
  borderRadius: "10px",
  color: "#F8FAFC",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
};

function EmptyChartState({ message = "No data available yet." }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-[10px] border border-dashed border-slate-800 bg-[#080E1A] p-4 text-center">
      <p className="text-xs font-medium text-slate-400">{message}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-xs text-slate-400">{subtitle}</p>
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
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#22D3EE", strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: "#22D3EE" }}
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
                  fill="#10B981"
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
                  stroke="#22D3EE"
                  fill="#22D3EE"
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
                  stroke="#14B8A6"
                  fill="#14B8A6"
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
