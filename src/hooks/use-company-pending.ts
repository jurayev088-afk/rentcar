"use client";

import { App } from "antd";
import { useCallback, type MouseEvent } from "react";
import {
  COMPANY_PENDING_TOAST,
  isOwnerLockedPath,
} from "../lib/company-pending";

export function useCompanyPending() {
  const { message } = App.useApp();
  /** Registratsiyadan keyin CRM tasdiqlashisiz ishlaydi */
  const pending = false;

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
