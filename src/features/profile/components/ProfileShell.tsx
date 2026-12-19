"use client";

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

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
      {!hub && !addCar ? <SidebarProfile /> : null}
      <main
        className={`min-w-0 flex-1 ${
          addCar
            ? "p-0 lg:ml-0"
            : `px-3 pb-6 pt-3 sm:px-5 sm:pb-8 sm:pt-4 ${
                hub ? "lg:px-7 lg:py-7" : "lg:ml-72 lg:px-7 lg:py-7"
              }`
        }`}
      >
        {!hub && !addCar ? <ProfileSubHeader /> : null}
        {children}
      </main>
    </div>
  );
}
