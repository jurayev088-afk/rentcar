import type { ReactNode } from "react";
import Navbar from "@/src/components/Navbar";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import HomeSoftDark from "@/src/features/home/HomeSoftDark";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="rento-home-page">
      <HomeSoftDark />
      <Navbar home />
      <Header />
      <main>{children}</main>
      <Footer home />
    </div>
  );
}
