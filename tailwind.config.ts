import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        venturo: {
          ink: "#0A0A0A",
          night: "#0A0E1A",
          deep: "#11172A",
          neon: "#E1FF00",
          star: "#E0E8F5",
          starDim: "#8FA3BF",
          border: "#1F2A40",
        },
        cluster: {
          insider: "#7F77DD",
          tech: "#378ADD",
          cosmico: "#1D9E75",
          welfare: "#D85A30",
          coach: "#639922",
          altro: "#888780",
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      letterSpacing: {
        wider2: "0.12em",
      },
    },
  },
  plugins: [],
};

export default config;
