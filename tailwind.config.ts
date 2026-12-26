import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      // one content width for header, pages and footer, so their edges line up
      screens: { sm: "640px", md: "768px", lg: "1024px", xl: "1280px", "2xl": "1320px" },
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        md: "2rem",
        lg: "2rem",
        xl: "2.5rem",
        "2xl": "3rem",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        heading: ["var(--font-heading)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        // one brand palette: any old decorative shade name resolves to banner blue, pink or navy-grey
        ...Object.fromEntries(["amber", "orange", "yellow", "purple", "violet", "indigo", "sky", "blue", "teal"].map((n) => [n, { 50: "#EEF8FF", 100: "#E3F3FE", 200: "#D4ECFD", 300: "#BCE3FB", 400: "#62A5D6", 500: "#1F74B2", 600: "#17639B", 700: "#17527F", 800: "#0D4478", 900: "#083158", 950: "#05213D" }])),
        ...Object.fromEntries(["rose", "pink", "fuchsia"].map((n) => [n, { 50: "#FFF0F3", 100: "#FFE3E8", 200: "#FFCCD5", 300: "#FFA3B5", 400: "#F3849B", 500: "#D9497B", 600: "#C4336A", 700: "#A82D53", 800: "#8E2546", 900: "#701D38", 950: "#4A1225" }])),
        ...Object.fromEntries(["stone", "neutral"].map((n) => [n, { 50: "#F8FCFF", 100: "#EEF5FB", 200: "#DCE7F0", 300: "#C3D2DE", 400: "#8496A6", 500: "#55636F", 600: "#46545F", 700: "#33424F", 800: "#1C3550", 900: "#0D2A47", 950: "#071B30" }])),
        // Mini Bunny core brand tokens
        "bunny-blue": {
          DEFAULT: "var(--c-blue, #1F74B2)", // Banner blue (primary)
          50: "#EEF6FC",
          100: "#D4ECFD",
          200: "#B9D7EF",
          300: "#8FC0E6",
          400: "#62A5D6",
          500: "var(--c-blue, #1F74B2)",
          600: "var(--c-blue-dark, #17639B)",
          700: "#17527F",
          800: "#124267",
          900: "#0E3350",
        },
        "bunny-powder": {
          DEFAULT: "#BCE3FB", // Powder Blue (secondary)
          50: "#F4F8FB",
          100: "#E3F3FE",
          200: "#DCE8F0",
          300: "#C3D6E5",
          400: "#B2CADB",
          500: "#BCE3FB",
          600: "#85A5BE",
          700: "#668AA6",
        },
        "bunny-pink": {
          DEFAULT: "#F7A3B3",
          50: "#FFF0F3",
          100: "#FFE3E8",
          200: "#FFCCD5",
          300: "#FFA3B5",
          400: "#F7A3B3",
          500: "#F45D7B",
          600: "#DB3859",
          700: "#B82341",
        },
        "bunny-cream": {
          DEFAULT: "#F3FAFF",
          50: "#FFFDF9",
          100: "#F3FAFF",
          200: "#FEF2E0",
          300: "#FCE5C2",
          400: "#F7D299",
          500: "#EDB86E",
        },
        // Legacy variable map preserved for template compatibility with baby boutique palette
        "bunny-navy": "var(--c-navy, #0D4478)",      // Deep Bunny Navy Blue (high contrast, warm, friendly)
        "bunny-coral": "var(--c-pink-light, #F3849B)",     // Pastel Pink / Coral Accent (hero buttons, highlights)
        "bunny-bg": "var(--c-bg, #F8FCFF)",         // Soft Warm White / Alabaster background
        "bunny-surface": "#FFFFFF",    // Crisp Pure White card surface
        "bunny-muted": "#EEF8FF",      // Warm Cream Muted container
        "bunny-border": "var(--c-line, #D4ECFD)",     // Soft Alabaster Border
        "bunny-text": "#24303E",       // Soft Charcoal for friendly legibility
        "bunny-text-muted": "#55636F", // Gentle Slate
        "bunny-success": "#38A169",    // Soft Sage Green
        "bunny-error": "#E53E3E",      // Soft Coral Red
        // admin and staff status colours (values in app/admin-theme.css)
        ...Object.fromEntries(["success", "warning", "danger", "info"].map((n) => [n, { DEFAULT: `var(--${n})`, soft: `var(--${n}-soft)`, line: `var(--${n}-line)` }])),
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        full: "9999px",
      },
      boxShadow: {
        "minibunny": "0 4px 20px rgba(74, 141, 183, 0.08)",
        "bunny": "0 6px 24px rgba(74, 141, 183, 0.10)",
        "bunny-soft": "0 2px 12px rgba(30, 62, 91, 0.04)",
        "bunny-pink": "0 4px 20px rgba(255, 117, 143, 0.20)",
      }
    },
  },
  plugins: [],
};
export default config;
