"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import ProfileSubHeader from "./ProfileSubHeader";
import SidebarProfile from "./SidebarProfile";

function isHubPath(pathname: string) {
  return (
    pathname === "/profile/renter/profile" ||
    pathname === "/profile/owner/profile"
  );
}

export default function ProfileShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hub = isHubPath(pathname);
  const addCar = pathname.includes("/moshinalarim/qoshish");
  const showSub = !hub && !addCar;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
      {!addCar ? <SidebarProfile /> : null}
      {showSub ? (
        <div
          className="sticky z-30 bg-[var(--h-bg)] px-3 py-2 lg:hidden"
          style={{ top: "var(--rento-nav-h)" }}
        >
          <ProfileSubHeader />
        </div>
      ) : null}
      <main
        className={`min-w-0 flex-1 ${
          addCar
            ? "p-0 lg:ml-0"
            : showSub
              ? "px-3 pb-6 pt-2 sm:px-5 sm:pb-8 lg:ml-72 lg:px-7 lg:pt-7 lg:pb-7"
              : "px-3 pb-6 pt-3 sm:px-5 sm:pb-8 sm:pt-4 lg:ml-72 lg:px-7 lg:py-7"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
