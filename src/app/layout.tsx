import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ConsentProvider, PrivacyAnalytics } from "@/lib/privacy/consent-context";
import { MarketProvider } from "@/lib/market/market-context";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PrivacyNotice } from "@/components/layout/PrivacyNotice";
import { JsonLd } from "@/components/seo/JsonLd";
import { globalSearchIndex } from "@/data/search-index";
import { getSiteUrl } from "@/lib/env";
import { webApplicationJsonLd, webSiteJsonLd } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { FlowyProvider } from "@/components/mascot/FlowyProvider";
import { FlowyPlayground } from "@/components/mascot/FlowyPlayground";
import { FlowyDarkModeOverlay } from "@/components/mascot/FlowyDarkModeOverlay";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";
import { PwaRegister } from "@/components/pwa/PwaRegister";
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
  applicationName: SITE_NAME,
  title: {
    default: "FaultFlow — Interactive appliance diagnostics",
    template: "%s | FaultFlow",
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: "FaultFlow" }],
  category: "home improvement",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    locale: "en",
    title: "FaultFlow — Interactive appliance diagnostics",
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "FaultFlow — Interactive appliance diagnostics",
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ConsentProvider>
          <I18nProvider>
            <FlowyProvider>
              <MarketProvider>
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-action focus:px-4 focus:py-2 focus:text-white"
                >
                  Skip to main content
                </a>
                <Header trees={globalSearchIndex} />
                <OfflineIndicator />
                <PrivacyNotice />
                <main id="main-content" className="flex-1">
                  {children}
                </main>
                <Footer />
                <PrivacyAnalytics />
                <JsonLd data={webSiteJsonLd()} />
                <JsonLd data={webApplicationJsonLd()} />
                <PwaRegister />
              </MarketProvider>
              <FlowyPlayground />
              <FlowyDarkModeOverlay />
            </FlowyProvider>
          </I18nProvider>
        </ConsentProvider>
      </body>
    </html>
  );
}
