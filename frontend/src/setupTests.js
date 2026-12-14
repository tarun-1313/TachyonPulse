import "@testing-library/jest-dom";

// Recharts ResponsiveContainer relies on ResizeObserver in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
