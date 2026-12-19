import type { Metadata, Viewport } from "next";
import { Khand, Mukta } from "next/font/google";
import { HireLink } from "@/components/HireLink";
import { site } from "@/data/site";
import { PreviewFor } from "@/components/PreviewFor";
import "./globals.css";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-mukta", display: "swap" });
const khand = Khand({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-khand", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { title: site.title, description: site.description, type: "website", locale: "en_IN" },
};
export const viewport: Viewport = { themeColor: "#d9dde0", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${mukta.variable} ${khand.variable} antialiased`}>
      <body className="font-sans">
        <a href="#message" className="btn sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10">
          {site.skipLink}
        </a>
        <PreviewFor copy={site.preview} />
        {children}
        <footer className="bg-ink text-white [&_:focus-visible]:outline-white">
          <p className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
            {site.footer.text} <HireLink />
          </p>
        </footer>
      </body>
    </html>
  );
}
