import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B2A4A",
          dark: "#071E36",
          light: "#123C66",
        },
        gold: {
          DEFAULT: "#C8962E",
          light: "#DBA944",
          dark: "#A97B1E",
        },
        teal: {
          DEFAULT: "#0F7F8C",
          light: "#1599A8",
          dark: "#0B626D",
        },
        ice: {
          DEFAULT: "#EAF3F6",
          soft: "#F3F8FA",
          border: "#D3E4EB",
        },
      },
      fontFamily: {
        heading: ["var(--font-montserrat)", "sans-serif"],
        sans: ["var(--font-open-sans)", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px -10px rgba(11, 42, 74, 0.12)",
        soft: "0 4px 20px -4px rgba(11, 42, 74, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
