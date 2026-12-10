/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        tp: {
          bg: "#0B0F19",
          sidebar: "#111827",
          card: "#151D2B",
          border: "#263244",
          blue: "#3B82F6",
          purple: "#A855F7",
        },
      },
    },
  },
  plugins: [],
};
