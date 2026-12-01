"use client";

import { StyleProvider } from "@ant-design/cssinjs";
import { App, ConfigProvider } from "antd";
import { useEffect, type ReactNode } from "react";
import uzUZ from "antd/locale/uz_UZ";

const popupToBody = () => document.body;

function isInsideSelectPopup(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      ".ant-select-dropdown, .rc-virtual-list, .rent-select-dropdown, .rent-picker-select-dropdown, .rent-time-boxes-dropdown, .rent-nk-menu, [data-nk-menu]",
    ),
  );
}

function hasOpenSelect() {
  return Boolean(
    document.querySelector(
      ".ant-select-dropdown:not(.ant-select-dropdown-hidden)",
    ),
  );
}

/** Faqat Select — DatePicker ni HECH QACHON avtomatik yopmaymiz (iOS viewport/klaviatura) */
function closeOpenSelects() {
  if (!hasOpenSelect()) return;

  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active.closest(".ant-select") &&
    !active.closest(".ant-picker")
  ) {
    active.blur();
  }

  document.body.dispatchEvent(
    new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
  );
}

export default function AntdProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onScroll = (event: Event) => {
      if (isInsideSelectPopup(event.target)) return;
      closeOpenSelects();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (isInsideSelectPopup(event.target)) return;
      closeOpenSelects();
    };

    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <StyleProvider layer>
      <ConfigProvider
        locale={uzUZ}
        getPopupContainer={popupToBody}
        theme={{
          token: {
            zIndexPopupBase: 3100,
            colorPrimary: "#00863e",
            colorLink: "#1f2d25",
            colorLinkHover: "#00863e",
            colorLinkActive: "#006f35",
          },
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </StyleProvider>
  );
}
