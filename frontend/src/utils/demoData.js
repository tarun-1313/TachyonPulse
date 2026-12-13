/**
 * Clearly labeled Week 1 demo/placeholder datasets.
 * Real monitoring and profiling metrics will replace these in Week 2+.
 */

export const DEMO_SUMMARY_METRICS = [
  {
    id: "total-websites",
    label: "Total Websites",
    value: "3",
    subtext: "Demo placeholder count",
    accent: "blue",
  },
  {
    id: "websites-online",
    label: "Websites Online",
    value: "2 / 3",
    subtext: "Demo availability ratio",
    accent: "green",
  },
  {
    id: "avg-response",
    label: "Avg Response Time",
    value: "142 ms",
    subtext: "Demo latency sample",
    accent: "purple",
  },
  {
    id: "connected-agents",
    label: "Connected Python Agents",
    value: "0",
    subtext: "Profiler integration pending",
    accent: "amber",
  },
  {
    id: "active-alerts",
    label: "Active Alerts",
    value: "1",
    subtext: "Demo alert placeholder",
    accent: "red",
  },
];

export const DEMO_RESPONSE_TIME_DATA = [
  { time: "10:00", ms: 128 },
  { time: "10:10", ms: 145 },
  { time: "10:20", ms: 132 },
  { time: "10:30", ms: 164 },
  { time: "10:40", ms: 139 },
  { time: "10:50", ms: 142 },
];

export const DEMO_AVAILABILITY_DATA = [
  { day: "Mon", uptime: 99.9 },
  { day: "Tue", uptime: 100.0 },
  { day: "Wed", uptime: 99.5 },
  { day: "Thu", uptime: 100.0 },
  { day: "Fri", uptime: 99.8 },
  { day: "Sat", uptime: 100.0 },
  { day: "Sun", uptime: 99.9 },
];

export const DEMO_CPU_DATA = [
  { time: "10:00", cpu: 18 },
  { time: "10:10", cpu: 24 },
  { time: "10:20", cpu: 41 },
  { time: "10:30", cpu: 33 },
  { time: "10:40", cpu: 27 },
  { time: "10:50", cpu: 22 },
];

export const DEMO_MEMORY_DATA = [
  { time: "10:00", mb: 210 },
  { time: "10:10", mb: 218 },
  { time: "10:20", mb: 234 },
  { time: "10:30", mb: 229 },
  { time: "10:40", mb: 226 },
  { time: "10:50", mb: 224 },
];

export const DEMO_RECENT_ACTIVITY = [
  {
    id: "evt-1",
    title: "Website registered",
    detail: "Example API (https://api.example.com) added to demo list",
    time: "2 mins ago",
    type: "info",
  },
  {
    id: "evt-2",
    title: "Monitoring service initialized",
    detail: "TachyonPulse Week 1 dashboard foundation ready",
    time: "12 mins ago",
    type: "success",
  },
  {
    id: "evt-3",
    title: "Python agent disconnected",
    detail: "worker-node-01 awaiting Week 2+ profiling agent protocol",
    time: "28 mins ago",
    type: "warning",
  },
];


export const INITIAL_DEMO_WEBSITES = [
  {
    id: "web-1",
    name: "Google",
    url: "https://www.google.com",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
  {
    id: "web-2",
    name: "YouTube",
    url: "https://www.youtube.com",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
  {
    id: "web-3",
    name: "Instagram",
    url: "https://www.instagram.com",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
  {
    id: "web-4",
    name: "TachyonPulse Docs",
    url: "https://docs.tachyonpulse.dev",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
  {
    id: "web-5",
    name: "Example Public API",
    url: "https://api.example.com/health",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
  {
    id: "web-6",
    name: "Local Simulator Health",
    url: "http://localhost:8001/health",
    status: "Not Monitored Yet",
    addedAt: "Demo entry",
  },
];

