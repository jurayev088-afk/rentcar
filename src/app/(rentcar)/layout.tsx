import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import QueryProvider from "@/src/provider/QueryProvider";
import AntdProvider from "@/src/provider/AntdProvider";
import UseMeContext from "@/src/constants/UseMeContext";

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

/** Mobil klaviatura ochilganda layout qisqarsin */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz">
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col !bg-[#F4F6F9] antialiased`}
      >
        <QueryProvider>
          <AntdProvider>
            <UseMeContext>{children}</UseMeContext>
          </AntdProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
