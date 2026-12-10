import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { ConsentProvider } from "@/lib/privacy/consent-context";
import { MarketProvider } from "@/lib/market/market-context";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PrivacyNotice } from "@/components/layout/PrivacyNotice";
import { JsonLd } from "@/components/seo/JsonLd";
import { getSiteUrl } from "@/lib/env";
import { webApplicationJsonLd, webSiteJsonLd } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n/i18n-context";
import { FlowyProvider } from "@/components/mascot/FlowyProvider";
import { DeferredFlowyPlayground } from "@/components/mascot/DeferredFlowyPlayground";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { GoogleAdsTag } from "@/components/layout/GoogleAdsTag";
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
        <Script id="faultflow-google-consent-default" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || []; function gtag(){window.dataLayer.push(arguments);} window.gtag = gtag; gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 }); gtag('set', 'ads_data_redaction', true); gtag('js', new Date());`}
        </Script>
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
                <Header />
                <OfflineIndicator />
                <PrivacyNotice />
                <main id="main-content" className="flex-1">
                  {children}
                </main>
                <Footer />
                <GoogleAdsTag />
                <JsonLd data={webSiteJsonLd()} />
                <JsonLd data={webApplicationJsonLd()} />
                <PwaRegister />
              </MarketProvider>
              <DeferredFlowyPlayground />
            </FlowyProvider>
          </I18nProvider>
        </ConsentProvider>
      </body>
    </html>
  );
}
