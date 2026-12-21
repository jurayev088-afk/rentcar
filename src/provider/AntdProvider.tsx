"use client";

import { StyleProvider } from "@ant-design/cssinjs";
import { App, ConfigProvider, theme as antdTheme } from "antd";
import { useEffect, type ReactNode } from "react";
import uzUZ from "antd/locale/uz_UZ";
import ruRU from "antd/locale/ru_RU";
import { useAppTheme } from "./ThemeProvider";
import { useLocale } from "@/src/i18n/LocaleProvider";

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

/** Select search / selector fokusda — klaviatura ochiq, scroll bilan yopilmasin */
function isSelectInteractionActive() {
  const active = document.activeElement;
  if (!(active instanceof Element)) return false;
  return Boolean(
    active.closest(
      ".ant-select-dropdown, .ant-select-selection-search, .ant-select-selection-search-input, .ant-select",
    ),
  );
}

/** Faqat Select — DatePicker ni HECH QACHON avtomatik yopmaymiz (iOS viewport/klaviatura) */
function closeOpenSelects() {
  if (!hasOpenSelect()) return;
  // Klaviatura / qidiruv input fokusida yopmaslik (1-bosishda yopilib ketmasin)
  if (isSelectInteractionActive()) return;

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
  const { theme } = useAppTheme();
  const { locale } = useLocale();
  const dark = theme === "dark";

  useEffect(() => {
    let ignoreCloseUntil = 0;
    const bumpIgnore = (ms = 700) => {
      ignoreCloseUntil = Math.max(ignoreCloseUntil, Date.now() + ms);
    };

    const shouldIgnoreClose = () =>
      Date.now() < ignoreCloseUntil || isSelectInteractionActive();

    const onScroll = (event: Event) => {
      if (isInsideSelectPopup(event.target)) return;
      if (shouldIgnoreClose()) return;
      closeOpenSelects();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (isInsideSelectPopup(event.target)) return;
      if (shouldIgnoreClose()) return;
      closeOpenSelects();
    };

    // Select ochilishi / search input fokusus — klaviatura viewportni suradi
    const onFocusIn = (event: FocusEvent) => {
      const t = event.target;
      if (!(t instanceof Element)) return;
      if (
        t.closest(
          ".ant-select, .ant-select-dropdown, .ant-select-selection-search-input",
        )
      ) {
        bumpIgnore(800);
      }
    };

    const onSelectOpen = () => bumpIgnore(900);

    const onVisualViewportChange = () => {
      // iOS klaviatura ochilishi/yopilishi — scroll event keladi
      if (hasOpenSelect() || isSelectInteractionActive()) {
        bumpIgnore(900);
      }
    };

    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("focusin", onFocusIn, true);
    window.addEventListener("rent-select-open", onSelectOpen);
    window.visualViewport?.addEventListener("resize", onVisualViewportChange);
    window.visualViewport?.addEventListener("scroll", onVisualViewportChange);

    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("focusin", onFocusIn, true);
      window.removeEventListener("rent-select-open", onSelectOpen);
      window.visualViewport?.removeEventListener(
        "resize",
        onVisualViewportChange,
      );
      window.visualViewport?.removeEventListener(
        "scroll",
        onVisualViewportChange,
      );
    };
  }, []);

  return (
    <StyleProvider layer>
      <ConfigProvider
        locale={locale === "ru" ? ruRU : uzUZ}
        getPopupContainer={popupToBody}
        theme={{
          algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            zIndexPopupBase: 3100,
            colorPrimary: "#00863e",
            colorLink: "inherit",
            colorLinkHover: "inherit",
            colorLinkActive: "inherit",
            ...(dark
              ? {
                  colorBgContainer: "rgb(36, 38, 42)",
                  colorBgElevated: "rgb(42, 44, 48)",
                  colorBgLayout: "rgb(26, 27, 30)",
                  colorText: "#f2f3f4",
                  colorTextSecondary: "#9aa0a6",
                  colorBorder: "rgb(48, 50, 55)",
                  colorSplit: "rgb(48, 50, 55)",
                }
              : {}),
          },
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </StyleProvider>
  );
}
