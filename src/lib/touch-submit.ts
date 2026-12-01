import type { MouseEvent, PointerEvent, TouchEvent } from "react";

/**
 * Mobil: input fokususda submit birinchi tapda ishlasin
 * (klaviatura yopilib click yo‘qolmasin).
 */
export function touchSubmitButtonProps(opts?: {
  disabled?: boolean;
  /** Touch qurilmada chaqiriladi; berilmasa button.click() */
  onSubmit?: () => void;
}) {
  return {
    onMouseDown: (e: MouseEvent) => {
      if (e.button === 0) e.preventDefault();
    },
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        e.preventDefault();
      }
    },
    onTouchEnd: (e: TouchEvent) => {
      if (opts?.disabled) return;
      e.preventDefault();
      if (opts?.onSubmit) {
        opts.onSubmit();
        return;
      }
      (e.currentTarget as HTMLButtonElement).click();
    },
  };
}
