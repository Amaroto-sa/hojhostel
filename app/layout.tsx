import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TawkToWidget from "@/components/TawkToWidget";

export const metadata: Metadata = {
  title: "HOJ Hostel | Safe, Clean & Comfortable Accommodation in Ajah, Lagos",
  description:
    "House of Jesse Hostel provides comfortable, affordable, and well-located accommodation with flexible payments for students, NYSC members, young professionals, and travelers in Ajah, Lagos.",
  keywords: [
    "hostel in Ajah",
    "Lagos hostel",
    "bed space Ajah",
    "affordable accommodation Lagos",
    "House of Jesse",
    "HOJ Hostel",
    "NYSC accommodation",
    "student hostel Lagos",
  ],
  openGraph: {
    title: "HOJ Hostel | House of Jesse — Comfortable Accommodation in Ajah",
    description:
      "Safe, clean, and affordable bed spaces and rooms in Ajah, Lagos. Daily, weekly, and monthly stays available.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Hanken+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#f7f1ea] text-[#1b2420]">
        <Providers>
          <Navbar />
          <main className="relative z-10 min-h-screen">{children}</main>
          <Footer />
          <TawkToWidget />
        </Providers>
      </body>
    </html>
  );
}
