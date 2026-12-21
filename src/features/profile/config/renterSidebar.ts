import {
  LayoutDashboard,
  CalendarCheck,
  Heart,
  MessageCircle,
  Headset,
  UserRound,
  LogOut,
  AlertTriangle,
} from "lucide-react";
import type { MessageKey } from "@/src/i18n/dictionaries";

export const renterSidebar: {
  titleKey: MessageKey;
  href: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    titleKey: "sidebar.overview",
    href: "/profile/renter/profile",
    icon: LayoutDashboard,
  },
  {
    titleKey: "sidebar.myBookings",
    href: "/profile/renter/bronlarim",
    icon: CalendarCheck,
  },
  {
    titleKey: "sidebar.favorites",
    href: "/sevimlilar",
    icon: Heart,
  },
  {
    titleKey: "sidebar.messages",
    href: "/profile/renter/xabarlar",
    icon: MessageCircle,
  },
  {
    titleKey: "sidebar.personal",
    href: "/profile/renter/malumotlar",
    icon: UserRound,
  },
  {
    titleKey: "sidebar.help",
    href: "/profile/renter/yordam-markazi",
    icon: Headset,
  },
  {
    titleKey: "sidebar.complaints",
    href: "/profile/renter/shikoyatlar",
    icon: AlertTriangle,
  },
  {
    titleKey: "sidebar.logout",
    href: "/",
    icon: LogOut,
  },
];
