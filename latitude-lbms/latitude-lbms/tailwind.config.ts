import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#0e1726", 2: "#13213a", 3: "#1b2d4d" },
        charcoal: "#0b111c",
        teal: { DEFAULT: "#2bb6a3", 2: "#1f9e8d" },
        ink: { DEFAULT: "#1b2434", 2: "#5a6679", 3: "#8a94a6" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
