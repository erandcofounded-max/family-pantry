import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F9F8F6",
        stone: "#F0EEE9",
        line: "#E2DFD9",
        ink: "#1C1C1E",
        muted: "#6B655C",
        brand: {
          green: "#2E6F40",
          greenSoft: "#EAF3EC",
          greenLine: "#C3DECB",
          amber: "#D97706",
          amberSoft: "#FDF3E4",
          amberInk: "#8A4A03",
          amberLine: "#EFD2A4",
          red: "#DC2626",
          redSoft: "#FDECEC",
          redInk: "#A11B1B",
          redLine: "#F3C6C6",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: ["Iowan Old Style", "Palatino Linotype", "Palatino", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(28, 28, 30, 0.04)",
        lift: "0 12px 32px rgba(28, 28, 30, 0.14)",
      },
      keyframes: {
        "sheet-up": {
          from: { transform: "translateY(4%)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "alert-in": {
          from: { transform: "translateY(-16px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
      },
      animation: {
        "sheet-up": "sheet-up 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)",
        "alert-in": "alert-in 0.2s ease-out",
        "fade-in": "fade-in 0.15s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
