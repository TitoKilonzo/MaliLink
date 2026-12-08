/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    night: "#0B1420", panel: "#111F2D", frost: "#F4F8FA", aurora: "#35D39A",
    "aurora-deep": "#159B70", muted: "#8FA2B3", line: "#243647"
  }, boxShadow: { glow: "0 0 30px rgba(53,211,154,.12)" } } },
  plugins: []
};
