"use client";

import { App } from "antd";
import { useCallback, type MouseEvent } from "react";
import { useUser } from "../constants/UseMeContext";
import {
  COMPANY_PENDING_TOAST,
  isOwnerLockedPath,
} from "../lib/company-pending";

export function useCompanyPending() {
  const { apiUser } = useUser();
  const { message } = App.useApp();
  const pending =
    apiUser?.role === "COMPANY" && apiUser.company?.status === "PENDING";

  const warnPending = useCallback(() => {
    message.warning(COMPANY_PENDING_TOAST);
  }, [message]);

  const onLockedNav = (href: string) => (event: MouseEvent) => {
    if (!pending || !isOwnerLockedPath(href)) return;
    event.preventDefault();
    warnPending();
  };

  return { pending, warnPending, onLockedNav };
}
