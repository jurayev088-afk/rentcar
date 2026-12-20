import type { ReactNode } from "react";
import Navbar from "@/src/components/Navbar";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar home />
      <Header />
      <main>{children}</main>
      <Footer home />
    </>
  );
}
