import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ["ui-monospace", "JetBrains Mono", "monospace"],
        sans: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        surface: {
          DEFAULT: "#1a1b26",
          elevated: "#24283b",
          muted: "#16161e",
        },
        accent: {
          DEFAULT: "#7aa2f7",
          muted: "#565f89",
        },
        ink: {
          DEFAULT: "#c0caf5",
          muted: "#a9b1d6",
          dim: "#787c99",
        },
      },
    },
  },
  plugins: [],
};
export default config;
