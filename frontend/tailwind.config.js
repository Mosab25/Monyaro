/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}", "./node_modules/daisyui/dist/**/*.js"],
  theme: {
    extend: {
      colors: {
        black: "#000000",
        base: "#000000",
        bg: "#000000",
        "purple-black": "#2A0C4C",
        surface: "#2A0C4C",
        surface2: "#1D0B35",
        soft: "#14081F",
        "royal-purple": "#715296",
        highlight: "#715296",
        info: "#C4ACDE",
        "soft-lavender": "#C4ACDE",
        muted: "#BFAFD0",
        "lavender-white": "#F1E5FF",
        income: "#34F5A8",
        expense: "#FF4D8D",
        warning: "#FFCA6B",
        danger: "#FF5B6E",
      },
      boxShadow: {
        glow: "0 16px 38px rgba(219, 31, 255, 0.28)",
        "purple-soft": "0 22px 70px rgba(112, 48, 239, 0.34)",
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        monyaro: {
          primary: "#715296",
          secondary: "#C4ACDE",
          accent: "#F1E5FF",
          neutral: "#2A0C4C",
          "base-100": "#000000",
          info: "#C4ACDE",
          success: "#34F5A8",
          warning: "#FFCA6B",
          error: "#FF4D8D",
        },
      },
    ],
    darkTheme: "monyaro",
  },
};
