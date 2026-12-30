import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import QueryProvider from "@/src/provider/QueryProvider";
import AntdProvider from "@/src/provider/AntdProvider";
import ThemeProvider from "@/src/provider/ThemeProvider";
import LocaleProvider from "@/src/i18n/LocaleProvider";
import UseMeContext from "@/src/constants/UseMeContext";
import UseWishlistContext from "@/src/constants/UseWishlist";
import TelegramWebAppInit from "@/src/components/TelegramWebAppInit";
import StagingBanner from "@/src/components/StagingBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RENTO — Avtomobil ijarsi",
  description: "O‘zbekiston bo‘ylab avtomobil ijarasi",
};

/** Mobil: klaviatura layoutni qisqartiradi; input zoom yo‘q (16px + scale) */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("rento.theme")||localStorage.getItem("rento.homeTheme")||"dark";var d=t!=="light";var r=document.documentElement;r.classList.add(d?"theme-dark":"theme-light",d?"home-dark":"home-light","on-home");r.style.colorScheme=d?"dark":"light";var l=localStorage.getItem("rento.locale")||"uz";r.lang=l==="uz-cyrl"?"uz-Cyrl":l==="ru"?"ru":"uz";}catch(e){}`,
          }}
        />
        <script src="https://telegram.org/js/telegram-web-app.js" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var tg=window.Telegram&&window.Telegram.WebApp;if(tg){tg.ready();tg.expand();if(!tg.isVersionAtLeast||tg.isVersionAtLeast("7.7"))tg.disableVerticalSwipes();document.documentElement.classList.add("telegram-webapp");}}catch(e){}`,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col bg-[var(--h-bg)] antialiased`}
      >
        <TelegramWebAppInit />
        <StagingBanner />
        <QueryProvider>
          <ThemeProvider>
            <LocaleProvider>
              <AntdProvider>
                <UseMeContext>
                  <UseWishlistContext>{children}</UseWishlistContext>
                </UseMeContext>
              </AntdProvider>
            </LocaleProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
