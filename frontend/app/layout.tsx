import type { Metadata, Viewport } from "next";
import { Public_Sans, Source_Serif_4 } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { LanguageProvider } from "@/hooks/use-language";
import "./globals.css";
import "katex/dist/katex.min.css";

const sans = Public_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.knowly-ai.my.id"),
  title: "Knowly AI",
  description: "Tanya jawab dokumen PDF dengan sumber halaman yang dapat diverifikasi.",
  alternates: {
    canonical: "https://www.knowly-ai.my.id",
    languages: {
      id: "https://www.knowly-ai.my.id?lang=id",
      en: "https://www.knowly-ai.my.id?lang=en",
      "x-default": "https://www.knowly-ai.my.id",
    },
  },
  openGraph: {
    title: "Knowly AI",
    description: "Tanya jawab dokumen PDF dengan sumber halaman yang dapat diverifikasi.",
    url: "https://www.knowly-ai.my.id",
    siteName: "Knowly AI",
    locale: "id_ID",
    alternateLocale: ["en_US"],
    type: "website",
  },
  icons: {
    icon: [
      { url: "/icon.png" },
      { url: "/favicon.ico" },
    ],
    apple: [
      { url: "/apple-touch-icon.png" },
    ],
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <LanguageProvider>
          {children}
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
