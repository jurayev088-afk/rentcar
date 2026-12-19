import Navbar from "@/src/components/Navbar";
import OwnerCompanyGate from "@/src/features/profile/components/OwnerCompanyGate";
import ProfileGuard from "@/src/features/profile/components/ProfileGuard";
import ProfileShell from "@/src/features/profile/components/ProfileShell";
import type { ReactNode } from "react";

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6f5]">
      <Navbar />

      <ProfileGuard>
        <OwnerCompanyGate>
          <ProfileShell>{children}</ProfileShell>
        </OwnerCompanyGate>
      </ProfileGuard>
    </div>
  );
}
