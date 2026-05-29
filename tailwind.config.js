/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ath: {
          primary: "#00e5ff",
          neon: "#39ffb6",
          dark: "#070c14",
          card: "#0f1728",
        },
      },
      boxShadow: {
        glass: "0 12px 40px rgba(0, 0, 0, 0.35)",
      },
    },
  },
  plugins: [],
};
