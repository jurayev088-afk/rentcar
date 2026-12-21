"use client";

import { Search, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";

import {
  placeTitle,
  searchYandexPlaces,
  YandexGeocodeError,
  type YandexPlace,
} from "@/src/lib/yandex-geocode";
import { useLocale } from "@/src/i18n/LocaleProvider";

export { placeTitle, type YandexPlace };

type AddressAutocompleteProps = {
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (place: YandexPlace) => void;
  onClear?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  inputClassName?: string;
};

export default function AddressAutocomplete({
  value,
  onValueChange,
  onSelect,
  onClear,
  placeholder,
  autoFocus,
  className = "",
  inputClassName = "",
}: AddressAutocompleteProps) {
  const { t } = useLocale();
  const ph = placeholder ?? t("geo.ph");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const skipFetchRef = useRef(false);
  const [results, setResults] = useState<YandexPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (skipFetchRef.current) {
      skipFetchRef.current = false;
      return;
    }

    const query = value.trim();
    if (query.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      setOpen(true);

      try {
        const places = await searchYandexPlaces(query, controller.signal);
        if (controller.signal.aborted) return;
        setResults(places);
      } catch (err) {
        if (controller.signal.aborted) return;
        setResults([]);
        setError(
          err instanceof YandexGeocodeError
            ? err.message
            : "Qidiruvda xatolik. Qayta urinib ko‘ring.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const choose = (place: YandexPlace) => {
    skipFetchRef.current = true;
    setOpen(false);
    setResults([]);
    setError("");
    onSelect(place);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    if (next.trim().length < 2) {
      setResults([]);
      setOpen(false);
      setError("");
      setLoading(false);
    }
    onValueChange(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && open && results.length > 0) {
      event.preventDefault();
      choose(results[0]);
    }
  };

  const showDropdown = open && value.trim().length >= 2;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div
        className={`flex h-12 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 shadow-lg transition focus-within:border-[#00863e] ${inputClassName}`}
      >
        <Search size={17} className="shrink-0 text-[#00863e]" />
        <input
          type="text"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (value.trim().length >= 2 && results.length > 0) setOpen(true);
          }}
          placeholder={ph}
          autoFocus={autoFocus}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
        />

        {loading && (
          <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-gray-200 border-t-[#00863e]" />
        )}

        {value && (
          <button
            type="button"
            aria-label={t("common.clear")}
            onClick={() => {
              setResults([]);
              setOpen(false);
              setError("");
              onValueChange("");
              onClear?.();
            }}
            className="shrink-0 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[1200] max-h-[320px] overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-xl">
          {loading && results.length === 0 && (
            <p className="px-3 py-3 text-xs text-gray-500">{t("geo.searching")}</p>
          )}

          {!loading && error && (
            <p className="px-3 py-3 text-xs text-red-600">{error}</p>
          )}

          {!loading && !error && results.length === 0 && (
            <p className="px-3 py-3 text-xs text-gray-500">
              {t("geo.none")}
            </p>
          )}

          {results.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => choose(place)}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f3faf6]"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eaf6ef] text-[#00863e]">
                <Search size={13} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-bold text-[#17211c]">
                  {placeTitle(place)}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-[#858e88]">
                  {place.displayName}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
