import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        school: {
          /* SMA crest maroon — replaces UBA forest green tokens */
          navy: {
            DEFAULT: "#2C0404",
            50: "#F9EDED",
            100: "#F0D4D4",
            200: "#E0A8A8",
            300: "#C96E6E",
            400: "#A83A3A",
            500: "#7A1A1A",
            600: "#5C1010",
            700: "#450A0A",
            800: "#350606",
            900: "#2C0404",
          },
          gold: {
            DEFAULT: "#C9A227",
            50: "#FBF6E9",
            100: "#F5EAC7",
            200: "#ECD88F",
            300: "#E2C557",
            400: "#D4A017",
            500: "#C9A227",
            600: "#A6861F",
            700: "#7A6417",
            800: "#523A05",
            900: "#302203",
          },
          /* Alias: school-green-* classes now resolve to SMA maroon */
          green: {
            DEFAULT: "#2C0404",
            50: "#F9EDED",
            100: "#F0D4D4",
            200: "#E0A8A8",
            300: "#C96E6E",
            400: "#A83A3A",
            500: "#7A1A1A",
            600: "#5C1010",
            700: "#450A0A",
            800: "#350606",
            900: "#2C0404",
            light: "#C9A227",
          },
        },
      },
      keyframes: {
        "hero-wave": {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(-2.5%, 2%, 0) scale(1.05)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "dot-drift": {
          "0%, 100%": { backgroundPosition: "0 0" },
          "50%": { backgroundPosition: "14px 10px" },
        },
      },
      animation: {
        "hero-wave": "hero-wave 16s ease-in-out infinite",
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        float: "float 6s ease-in-out infinite",
        "dot-drift": "dot-drift 22s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
