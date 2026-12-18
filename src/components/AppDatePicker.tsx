
"use client";

import { DatePicker } from "antd";
import type { DatePickerProps } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { createPortal } from "react-dom";

const MONTHS_UZ = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];

const popupToBody = () => document.body;

const PICKER_OPEN_EVENT = "rent-datepicker-open";

let blockOpenUntil = 0;

function armPickerGuard(ms = 700) {
  blockOpenUntil = Math.max(blockOpenUntil, Date.now() + ms);
}

type MenuOption = {
  value: number;
  label: string;
};

/** Input ishlatilmaydi — iOS klaviaturasi ochilmaydi */
function NoKeyboardMenu({
  value,
  options,
  onChange,
  className,
  menuClassName,
  align = "left",
}: {
  value: number;
  options: MenuOption[];
  onChange: (value: number) => void;
  className?: string;
  menuClassName?: string;
  align?: "left" | "right" | "center";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;

    let ignoreScrollUntil = Date.now() + 450;

    const place = () => {
      const btn = btnRef.current;
      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const width = Math.max(rect.width, 96);

      let left = rect.left;

      if (align === "right") left = rect.right - width;
      if (align === "center") {
        left = rect.left + rect.width / 2 - width / 2;
      }

      left = Math.min(
        Math.max(8, left),
        window.innerWidth - width - 8,
      );

      const gap = 6;
      const spaceBelow = window.innerHeight - rect.bottom - gap - 8;
      const spaceAbove = rect.top - gap - 8;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;

      const maxHeight = Math.max(
        160,
        Math.min(280, openUp ? spaceAbove : spaceBelow),
      );

      setMenuStyle({
        position: "fixed",
        left,
        width,
        top: openUp ? undefined : rect.bottom + gap,
        bottom: openUp
          ? window.innerHeight - rect.top + gap
          : undefined,
        maxHeight,
        zIndex: 100060,
      });
    };

    place();

    window.requestAnimationFrame(() => {
      const menu = document.querySelector<HTMLElement>(
        `[data-nk-menu="${listId}"]`,
      );

      const active = menu?.querySelector<HTMLElement>(
        ".rent-nk-menu__item.is-active",
      );

      if (menu && active) {
        menu.scrollTop = Math.max(
          0,
          active.offsetTop -
            menu.clientHeight / 2 +
            active.clientHeight / 2,
        );
      }

      ignoreScrollUntil = Date.now() + 200;
    });

    const isInsideMenu = (target: EventTarget | null) =>
      target instanceof Element &&
      Boolean(target.closest(`[data-nk-menu="${listId}"]`));

    const onDoc = (e: Event) => {
      const target = e.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      if (isInsideMenu(target)) return;

      setOpen(false);
    };

    const onScroll = (e: Event) => {
      if (Date.now() < ignoreScrollUntil) return;
      if (isInsideMenu(e.target)) return;

      setOpen(false);
    };

    window.addEventListener("resize", place);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchend", onDoc, { passive: true });
    window.addEventListener("scroll", onScroll, true);

    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchend", onDoc);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, align, listId]);

  const menu =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            data-nk-menu={listId}
            className={`rent-nk-menu ${menuClassName ?? ""}`}
            style={menuStyle}
            role="listbox"
            onTouchMove={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
          >
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                className={`rent-nk-menu__item${
                  opt.value === value ? " is-active" : ""
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`rent-nk ${className ?? ""}`} ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="rent-nk__btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") {
            e.stopPropagation();
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        {selected?.label ?? "—"}
      </button>

      {menu}
    </div>
  );
}

function PickerMonthYearHeader({
  value,
  onChange,
  yearMin,
  yearMax,
}: {
  value: Dayjs;
  onChange: (date: Dayjs) => void;
  yearMin: number;
  yearMax: number;
}) {
  const years: MenuOption[] = [];

  for (let y = yearMax; y >= yearMin; y -= 1) {
    years.push({
      value: y,
      label: String(y),
    });
  }

  return (
    <div className="rent-picker-header">
      <button
        type="button"
        className="rent-picker-nav"
        aria-label="Oldingi oy"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange(value.subtract(1, "month"))}
      >
        <LeftOutlined />
      </button>

      <NoKeyboardMenu
        className="rent-picker-month-select"
        menuClassName="rent-picker-select-dropdown"
        value={value.month()}
        options={MONTHS_UZ.map((label, i) => ({
          value: i,
          label,
        }))}
        onChange={(m) => onChange(value.month(m))}
      />

      <NoKeyboardMenu
        className="rent-picker-year-select"
        menuClassName="rent-picker-select-dropdown"
        value={value.year()}
        options={years}
        onChange={(y) => onChange(value.year(y))}
      />

      <button
        type="button"
        className="rent-picker-nav"
        aria-label="Keyingi oy"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange(value.add(1, "month"))}
      >
        <RightOutlined />
      </button>
    </div>
  );
}

export type AppDatePickerProps = Omit<
  DatePickerProps,
  "popupClassName"
> & {
  yearMin?: number;
  yearMax?: number;
  popupClassName?: string;
};

/** Sana tanlash komponenti */
export function AppDatePicker({
  className,
  popupClassName,
  classNames: _classNames,
  getPopupContainer,
  allowClear = true,
  placement = "bottomLeft",
  yearMin = dayjs().year() - 100,
  yearMax = dayjs().year() + 2,
  value,
  defaultValue,
  open,
  onOpenChange,
  onChange,
  panelRender,
  ...props
}: AppDatePickerProps) {
  const pickerId = useId();

  const clampPanel = (date: Dayjs) => {
    let next = date;
    if (next.year() > yearMax) next = next.year(yearMax);
    if (next.year() < yearMin) next = next.year(yearMin);
    return next;
  };

  const fallbackPanel = () => clampPanel(dayjs());

  const seed =
    (value && dayjs.isDayjs(value) && value.isValid() && value) ||
    (defaultValue &&
      dayjs.isDayjs(defaultValue) &&
      defaultValue.isValid() &&
      defaultValue) ||
    fallbackPanel();

  const wrapRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const [pickerValue, setPickerValue] = useState<Dayjs>(seed);
  const [innerOpen, setInnerOpen] = useState(false);
  const [ghostShield, setGhostShield] = useState(false);
  const [backdropReady, setBackdropReady] = useState(false);
  const shieldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isOpen = open ?? innerOpen;

  useEffect(() => {
    if (value && dayjs.isDayjs(value) && value.isValid()) {
      setPickerValue(value);
    }
  }, [value]);

  const showGhostShield = () => {
    armPickerGuard(500);
    setGhostShield(true);
    if (shieldTimer.current) clearTimeout(shieldTimer.current);
    shieldTimer.current = setTimeout(() => {
      setGhostShield(false);
      shieldTimer.current = null;
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (shieldTimer.current) clearTimeout(shieldTimer.current);
      if (readyTimer.current) clearTimeout(readyTimer.current);
    };
  }, []);

  const setOpen = (next: boolean) => {
    if (next) {
      if (Date.now() < blockOpenUntil) return;

      openedAt.current = Date.now();
      setInnerOpen(true);
      setBackdropReady(false);
      onOpenChange?.(true);
      window.dispatchEvent(
        new CustomEvent(PICKER_OPEN_EVENT, { detail: pickerId }),
      );

      const nextSeed =
        (value && dayjs.isDayjs(value) && value.isValid() && value) ||
        pickerValue ||
        fallbackPanel();

      setPickerValue(clampPanel(nextSeed));

      if (readyTimer.current) clearTimeout(readyTimer.current);
      readyTimer.current = setTimeout(() => setBackdropReady(true), 400);
      return;
    }

    // Ochilishdagi birinchi bosish orqa fonga tushib yopmasin
    if (Date.now() - openedAt.current < 400) return;

    setInnerOpen(false);
    setBackdropReady(false);
    onOpenChange?.(false);
  };

  const commitDate = (date: Dayjs) => {
    const next = clampPanel(date);
    openedAt.current = 0;
    setPickerValue(next);
    onChange?.(next, next.format("DD.MM.YYYY"));
    setInnerOpen(false);
    setBackdropReady(false);
    onOpenChange?.(false);
    showGhostShield();
  };

  const onCellPick = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const cell = target.closest(".ant-picker-cell");
    if (!cell || cell.classList.contains("ant-picker-cell-disabled")) return;

    const title = cell.getAttribute("title");
    if (!title) return;

    const picked = dayjs(title);
    if (!picked.isValid()) return;

    event.preventDefault();
    event.stopPropagation();
    commitDate(picked);
  };

  useEffect(() => {
    const onOtherOpen = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (id !== pickerId) {
        setInnerOpen(false);
        onOpenChange?.(false);
      }
    };

    window.addEventListener(PICKER_OPEN_EVENT, onOtherOpen);
    return () => window.removeEventListener(PICKER_OPEN_EVENT, onOtherOpen);
  }, [pickerId, onOpenChange]);

  const popupRoot = [
    "rent-picker-popup",
    "rent-picker-popup--custom-header",
    popupClassName,
  ]
    .filter(Boolean)
    .join(" ");

  const overlay =
    typeof document !== "undefined" && (isOpen || ghostShield)
      ? createPortal(
          <>
            {isOpen && (
              <button
                type="button"
                aria-label="Kalendarni yopish"
                className={`rent-picker-backdrop${backdropReady ? " is-ready" : ""}`}
                onClick={() => setOpen(false)}
              />
            )}
            {ghostShield && (
              <div className="rent-picker-ghost-shield" aria-hidden />
            )}
          </>,
          document.body,
        )
      : null;

  return (
    <div className="rent-picker-wrap" ref={wrapRef}>
      {overlay}
      <DatePicker
        {...props}
        value={value}
        defaultValue={defaultValue}
        open={isOpen}
        onOpenChange={setOpen}
        onChange={(date, dateString) => {
          onChange?.(date, dateString);
          const picked = Array.isArray(date) ? date[0] : date;
          if (picked && dayjs.isDayjs(picked) && picked.isValid()) {
            commitDate(picked);
          }
        }}
        pickerValue={pickerValue}
        onPickerValueChange={(next) => {
          const picked = Array.isArray(next) ? next[0] : next;
          if (picked && dayjs.isDayjs(picked) && picked.isValid()) {
            setPickerValue(clampPanel(picked));
          }
        }}
        inputReadOnly
        autoComplete="off"
        needConfirm={false}
        allowClear={allowClear}
        placement={placement}
        getPopupContainer={getPopupContainer ?? popupToBody}
        className={[
          "rent-picker",
          "!w-full",
          "!rounded-xl",
          className?.includes("h-") ? "" : "!h-12",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        classNames={{
          popup: {
            root: popupRoot,
          },
        }}
        panelRender={(origin) => {
          const body = (
            <div className="rent-picker-panel-wrap">
              <div
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <PickerMonthYearHeader
                  value={pickerValue}
                  onChange={(next) => setPickerValue(clampPanel(next))}
                  yearMin={yearMin}
                  yearMax={yearMax}
                />
              </div>

              <div
                className="rent-picker-panel-body"
                onPointerUp={onCellPick}
              >
                {origin}
              </div>
            </div>
          );

          return panelRender ? panelRender(body) : body;
        }}
      />
    </div>
  );
}

type DateTimeProps = Omit<
  AppDatePickerProps,
  "showTime" | "format"
> & {
  format?: string;
};

export function AppDateTimePicker({
  format = "DD.MM.YYYY",
  yearMin = 1920,
  yearMax = dayjs().year() + 2,
  ...props
}: DateTimeProps) {
  return (
    <AppDatePicker
      {...props}
      yearMin={yearMin}
      yearMax={yearMax}
      format={format}
    />
  );
}

const HOUR_OPTIONS: MenuOption[] = Array.from(
  { length: 24 },
  (_, h) => ({
    value: h,
    label: String(h).padStart(2, "0"),
  }),
);

const MINUTE_OPTIONS: MenuOption[] = [0, 15, 30, 45].map((m) => ({
  value: m,
  label: String(m).padStart(2, "0"),
}));

/** Soat va daqiqani tanlash */
export function RentTimeBoxes({
  hour = 12,
  minute = 0,
  onChange,
}: {
  hour?: number;
  minute?: number;
  onChange?: (hour: number, minute: number) => void;
}) {
  const safeMinute = MINUTE_OPTIONS.some(
    (o) => o.value === minute,
  )
    ? minute
    : 0;

  return (
    <div className="rent-time-boxes">
      <NoKeyboardMenu
        className="rent-time-boxes__part"
        menuClassName="rent-time-boxes-dropdown"
        value={hour}
        options={HOUR_OPTIONS}
        align="center"
        onChange={(h) => onChange?.(h, safeMinute)}
      />

      <span className="rent-time-boxes__colon" aria-hidden>
        :
      </span>

      <NoKeyboardMenu
        className="rent-time-boxes__part"
        menuClassName="rent-time-boxes-dropdown"
        value={safeMinute}
        options={MINUTE_OPTIONS}
        align="center"
        onChange={(m) => onChange?.(hour, m)}
      />
    </div>
  );
}
