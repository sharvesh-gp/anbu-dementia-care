import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Inter, Noto_Sans_Tamil } from "next/font/google";
import { Providers } from "./providers";
import { Shell } from "@/components/Shell";
import "./globals.css";

const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", weight: ["400", "600", "700"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: "Anbu · அன்பு — your Bee hears the hard moments of dementia care; Anbu helps you practise them",
  description:
    "Family caregivers practise, out loud in Tamil or English, what to say in the hard moments of dementia care, with feedback written by trainers.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0820" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${tamil.variable} ${inter.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <Suspense fallback={null}>
          <Providers>
            <Shell>{children}</Shell>
          </Providers>
        </Suspense>
      </body>
    </html>
  );
}
