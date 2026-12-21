import {
  LayoutDashboard,
  CarFront,
  CalendarCheck,
  MessageCircle,
  UserRound,
  Headset,
  LogOut,
  AlertTriangle,
} from "lucide-react";
import type { MessageKey } from "@/src/i18n/dictionaries";

export const ownerSidebar: {
  titleKey: MessageKey;
  href: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    titleKey: "sidebar.overview",
    href: "/profile/owner/profile",
    icon: LayoutDashboard,
  },
  {
    titleKey: "sidebar.myCars",
    href: "/profile/owner/moshinalarim",
    icon: CarFront,
  },
  {
    titleKey: "sidebar.bookings",
    href: "/profile/owner/bronlar",
    icon: CalendarCheck,
  },
  {
    titleKey: "sidebar.messages",
    href: "/profile/owner/xabarlar",
    icon: MessageCircle,
  },
  {
    titleKey: "sidebar.personal",
    href: "/profile/owner/malumotlar",
    icon: UserRound,
  },
  {
    titleKey: "sidebar.help",
    href: "/profile/owner/yordam-markazi",
    icon: Headset,
  },
  {
    titleKey: "sidebar.complaints",
    href: "/profile/owner/shikoyatlar",
    icon: AlertTriangle,
  },
  {
    titleKey: "sidebar.logout",
    href: "/",
    icon: LogOut,
  },
];
