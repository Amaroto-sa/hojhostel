import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                hoj: {
                    green: "#111111",
                    deep: "#000000",
                    gold: "#ff7a1a",
                    goldDark: "#e0660f",
                    cream: "#f7f1ea",
                    ink: "#1c1917",
                    muted: "#57534e",
                    line: "#ddd3c6",
                },
                background: {
                    DEFAULT: "#f7f1ea",
                    soft: "#efe7dc"
                },
                panel: {
                    DEFAULT: "#ffffff",
                    2: "#f7f1ea"
                },
                line: "#ddd3c6",
                text: {
                    DEFAULT: "#1c1917",
                    muted: "#57534e"
                },
                orange: {
                    DEFAULT: "#ff7a1a",
                    2: "#e0660f",
                    soft: "rgba(255,122,26,0.15)"
                }
            },
            fontFamily: {
                sans: ["var(--sans)"],
                display: ["var(--serif)"],
                serif: ["var(--serif)"],
            },
            boxShadow: {
                glow: "0 10px 30px rgba(255,122,26,0.28)",
                card: "0 25px 70px rgba(0,0,0,0.35)",
            },
            backgroundImage: {
                "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
            }
        },
    },
    plugins: [],
};
export default config;
