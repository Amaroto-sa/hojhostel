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
                    green: "#0B0907",
                    deep: "#000000",
                    gold: "#FFB400",
                    goldDark: "#E09A00",
                    orange: "#FF5A00",
                    orangeDeep: "#E04600",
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
                    DEFAULT: "#FF5A00",
                    2: "#E04600",
                    soft: "rgba(255,90,0,0.15)"
                }
            },
            fontFamily: {
                sans: ["var(--sans)"],
                display: ["var(--serif)"],
                serif: ["var(--serif)"],
            },
            boxShadow: {
                glow: "0 10px 30px rgba(255,90,0,0.28)",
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
