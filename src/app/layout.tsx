import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ConsentProvider, PrivacyAnalytics } from "@/lib/privacy/consent-context";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "FaultFlow — Interactive appliance diagnostics",
    template: "%s | FaultFlow",
  },
  description:
    "Fast, source-verified Yes/No diagnostic trees for broken washing machines and dishwashers — with safety gates, honest community fix data, and a Fix-vs-Replace calculator.",
  openGraph: {
    siteName: "FaultFlow",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ConsentProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-white"
          >
            Skip to main content
          </a>
          <Header />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <PrivacyAnalytics />
        </ConsentProvider>
      </body>
    </html>
  );
}
