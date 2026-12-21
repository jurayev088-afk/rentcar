"use client";

import { useEffect } from "react";

/** Barcha sahifalar home palitrasini oladi */
export default function HomeSoftDark() {
  useEffect(() => {
    document.documentElement.classList.add("on-home");
  }, []);

  return null;
}
