export const COMPANY_PENDING_TOAST =
  "Siz hozir tekshiruvdasiz. Admin tasdiqlagach mashina qo‘sha olasiz.";

export function isOwnerPendingAllowedPath(pathname: string) {
  return (
    pathname === "/profile/owner/profile" ||
    pathname.startsWith("/profile/owner/malumotlar") ||
    pathname.startsWith("/profile/owner/xabarlar") ||
    pathname.startsWith("/profile/owner/yordam-markazi") ||
    pathname.startsWith("/profile/owner/shikoyatlar")
  );
}

export function isOwnerLockedPath(href: string) {
  return href.startsWith("/profile/owner") && !isOwnerPendingAllowedPath(href);
}
