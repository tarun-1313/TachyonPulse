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
  backgroundColor: "#FFFFFF",
  border: "1px solid #E3E9ED",
  borderRadius: "10px",
  color: "#172B3A",
  fontSize: "12px",
  boxShadow: "0 4px 12px -2px rgba(23, 43, 58, 0.08)",
};

function EmptyChartState({ message = "No monitoring data available yet." }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-[10px] border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-4 text-center">
      <p className="text-xs font-medium text-[#718096]">{message}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#172B3A]">{title}</h3>
        <p className="text-xs text-[#718096]">{subtitle}</p>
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
                  domain={[0, 100]}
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
          <EmptyChartState message="No Python agent metrics available yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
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
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Python Process Memory Usage"
        subtitle="Measured RSS memory footprint from connected agent (MB)"
      >
        {chartData.length === 0 ? (
          <EmptyChartState message="No Python agent metrics available yet." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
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
          </div>
        )}
      </ChartCard>
    </div>
  );
}
