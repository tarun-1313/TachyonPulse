/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "Manrope",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        aurora: {
          bg: "#080D18",
          card: "#111C2D",
          elevated: "#1D2B40",
          border: "#23334B",
          mint: "#45D6C5",
          blue: "#648CFF",
          violet: "#A78BFA",
          warning: "#F5B85B",
          critical: "#F16D83",
          text: "#E5ECF5",
          muted: "#8E9FB8",
        },
        arctic: {
          bg: "#F4F7F8",
          surface: "#FFFFFF",
          text: "#172B3A",
          muted: "#718096",
          accent: "#087E8B",
          accentSoft: "#4C9FAD",
          success: "#159B72",
          warning: "#E5A33D",
          error: "#D95757",
          border: "#E3E9ED",
        },
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(23, 43, 58, 0.04)",
        "card-hover": "0 4px 12px -2px rgba(23, 43, 58, 0.06)",
      },
    },
  },
  plugins: [],
};
