"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { UploadFile } from "antd";
import {
  App,
  Input,
  InputNumber,
  Button,
  Upload,
  Switch,
} from "antd";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  Pencil,
  Sparkles,
  X,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { CloudUploadOutlined } from "@ant-design/icons";

import { useBrandModels, useBrands } from "@/src/hooks/use-brands";
import { useCategories } from "@/src/hooks/use-categories";
import { useRegions } from "@/src/hooks/use-regions";
import { useDistricts } from "@/src/hooks/use-districts";
import {
  useCreateCar,
  useMyCar,
  useUpdateCar,
} from "@/src/hooks/use-my-cars";
import { formatMoneyAmount } from "@/src/lib/format";
import { brandLabel } from "@/src/lib/media";
import { mapApiCarToUi } from "@/src/lib/map-car";
import { uploadImageFile } from "@/src/lib/upload-media";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { fetchStaticDistricts } from "@/src/lib/static-catalog";
import {
  loadLastCarPlace,
  saveLastCarPlace,
} from "@/src/lib/last-car-place";
import type { District, Region } from "@/src/types/api";
import {
  formatUzPhoneDisplay,
  plateDigitsOnly,
  toE164Uz,
  uzPhoneComplete,
} from "@/src/lib/input-masks";
import { useUser } from "@/src/constants/UseMeContext";
import LocationPicker, { type ResolvedLocation } from "./LocationPicker";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { localizedName } from "@/src/i18n/locales";
import { categoryLabel } from "@/src/i18n/category-label";
import type { MessageKey } from "@/src/i18n/dictionaries";

const FUEL_MAP: Record<string, string> = {
  Benzin: "BENZIN",
  Metan: "METAN",
  Propan: "PROPAN",
  Dizel: "DIZEL",
  Gibrid: "GIBRID",
  Elektro: "ELEKTRO",
};

const TRANSMISSION_MAP: Record<string, string> = {
  Avtomat: "AVTOMAT",
  Mexanika: "MEXANIKA",
};

const FUEL_LABEL: Record<string, string> = {
  BENZIN: "Benzin",
  METAN: "Metan",
  PROPAN: "Propan",
  DIZEL: "Dizel",
  GIBRID: "Gibrid",
  ELEKTRO: "Elektro",
};

const TRANSMISSION_LABEL: Record<string, string> = {
  AVTOMAT: "Avtomat",
  MEXANIKA: "Mexanika",
};

/** Koordinatani xavfsiz tekshirish — noto‘g‘ri qiymat yuborilmaydi */
function validCoord(value: number | undefined, limit: number): number | undefined {
  if (value == null) return undefined;
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : undefined;
}

const FUEL_OPTIONS: { value: string; key: MessageKey }[] = [
  { value: "Benzin", key: "add.fuel.benzin" },
  { value: "Metan", key: "add.fuel.metan" },
  { value: "Propan", key: "add.fuel.propan" },
  { value: "Dizel", key: "add.fuel.dizel" },
  { value: "Gibrid", key: "add.fuel.gibrid" },
  { value: "Elektro", key: "add.fuel.elektro" },
];

const GEAR_OPTIONS: { value: string; key: MessageKey }[] = [
  { value: "Avtomat", key: "add.auto" },
  { value: "Mexanika", key: "add.manual" },
];

/** "Toshkent viloyati" / "Toshkent shahri" kabi nomlarni solishtirish uchun soddalashtirish */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  ғ: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  қ: "q",
  л: "l",
  м: "m",
  н: "n",
  ң: "n",
  о: "o",
  ө: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ў: "o",
  ф: "f",
  х: "x",
  ҳ: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ъ: "",
  ы: "i",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

function transliterate(value: string): string {
  return value.replace(/[а-яёўқғҳ]/g, (char) => CYRILLIC_TO_LATIN[char] ?? char);
}

function normalizePlaceName(value?: string | null): string {
  return transliterate((value ?? "").toLowerCase())
    .replace(/[‘’'ʻ`]/g, "")
    .replace(
      /\b(viloyati|viloyat|shahri|shahar|tumani|tuman|respublikasi|respublika|oblasti|oblast|rayona|rayon|goroda|gorod|kraya|kray)\b/g,
      "",
    )
    .replace(/[^a-z0-9]+/g, "")
    // Ruscha sifat qo‘shimchasi: "Ташкентская область" → "tashkentskaya" → "tashkent"
    .replace(/(skaya|skiy|skoye|skoe|skoy)$/g, "");
}

/** "Olmaliq" va "Алмалык" kabi yozilish farqlari uchun undosh skelet */
function placeSkeleton(value?: string | null): string {
  return normalizePlaceName(value)
    .replace(/[aeiouy]/g, "")
    .replace(/q/g, "k")
    .replace(/x/g, "h")
    .replace(/kh/g, "h")
    .replace(/ts/g, "s")
    .replace(/ch/g, "c")
    .replace(/sh/g, "s")
    .replace(/j/g, "c");
}

/** Nomlar ro'yxatidan geokoder nomiga eng mos elementni topish */
function matchByName<T extends { name?: string | null; nameUz?: string | null }>(
  items: T[],
  candidates: (string | undefined)[],
): T | undefined {
  const keys = candidates
    .map((value) => normalizePlaceName(value))
    .filter((value) => value.length >= 3);

  for (const key of keys) {
    const exact = items.find(
      (item) => normalizePlaceName(item.nameUz || item.name) === key,
    );
    if (exact) return exact;
  }

  for (const key of keys) {
    const partial = items.find((item) => {
      const full = normalizePlaceName(item.nameUz || item.name);
      return full.length >= 3 && (full.includes(key) || key.includes(full));
    });
    if (partial) return partial;
  }

  for (const key of keys) {
    const skeleton = placeSkeleton(key);
    if (skeleton.length < 3) continue;
    const fuzzy = items.find(
      (item) => placeSkeleton(item.nameUz || item.name) === skeleton,
    );
    if (fuzzy) return fuzzy;
  }

  return undefined;
}

/** Reverse geokod natijasidan viloyatni aniqlash */
function resolveRegion(
  regions: Region[],
  location: ResolvedLocation,
): Region | undefined {
  const pickCityLevel = (matches: Region[]) =>
    matches.find((region) => /shahar/i.test(region.nameUz || region.name)) ??
    matches[0];
  const pickRegionLevel = (matches: Region[]) =>
    matches.find((region) => /viloyat/i.test(region.nameUz || region.name)) ??
    matches[0];

  const findMatches = (key: string) =>
    regions.filter((region) =>
      normalizePlaceName(region.nameUz || region.name).includes(key),
    );

  const cityKey = normalizePlaceName(location.city);
  const stateKey = normalizePlaceName(location.region);

  // "Ташкентская область" kabi viloyat darajasidagi nom avval tekshiriladi
  const regionIsProvince = /(област|обл\.|вилоят|viloyat|region)/i.test(
    location.region ?? "",
  );
  if (regionIsProvince && stateKey.length >= 3) {
    const matches = findMatches(stateKey);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) return pickRegionLevel(matches);
  }

  if (cityKey.length >= 3) {
    const matches = findMatches(cityKey);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) return pickCityLevel(matches);
  }

  if (stateKey.length >= 3) {
    const matches = findMatches(stateKey);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      return cityKey === stateKey ? pickCityLevel(matches) : pickRegionLevel(matches);
    }
  }

  return matchByName(regions, [location.city, location.region]);
}

/** Server eski versiyada bo‘lsa lat/lng ni rad etadi — shu xatoni ajratamiz */
function isUnsupportedCoordinateError(error: unknown): boolean {
  const text = getApiErrorMessage(error, "").toLowerCase();
  return (
    text.includes("should not exist") &&
    (text.includes("lat") || text.includes("lng"))
  );
}

type Draft = {
  brand?: string;
  model?: string;
  year?: number;
  categoryId?: string;
  number?: string;
  transmission: string;
  fuels: string[];
  engine?: string;
  seats: number;
  airCondition: boolean;
  regionId?: string;
  districtId?: string;
  address?: string;
  lat?: number;
  lng?: number;
  price?: number;
  regionPrice?: number;
  hourlyPrice?: number;
  deposit?: number;
  minDays: number;
  dailyKmLimit?: number;
  licenseRequired: boolean;
  deliveryAvailable: boolean;
  description?: string;
  rules?: string;
  phone?: string;
};

type StepId =
  | "brand"
  | "model"
  | "year"
  | "look"
  | "tech"
  | "engine"
  | "place"
  | "price"
  | "terms"
  | "photos"
  | "phone"
  | "extra";

const STEPS: { id: StepId; q: MessageKey }[] = [
  { id: "brand", q: "add.q.brand" },
  { id: "model", q: "add.q.model" },
  { id: "year", q: "add.q.year" },
  { id: "look", q: "add.q.look" },
  { id: "tech", q: "add.q.tech" },
  { id: "engine", q: "add.q.engine" },
  { id: "place", q: "add.q.place" },
  { id: "price", q: "add.q.price" },
  { id: "terms", q: "add.q.terms" },
  { id: "photos", q: "add.q.photos" },
  { id: "phone", q: "add.q.phone" },
  { id: "extra", q: "add.q.extra" },
];

const TAP_MOVE_PX = 12;

const FIELD_SEL =
  "input, textarea, [contenteditable='true'], .ant-input-number, .ant-input-number-input, .ant-input, .ant-input-affix-wrapper, .ant-select-selector";

function isFieldTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest(FIELD_SEL));
}

/** Input focusini saqlash — chip/switch bosilganda klaviatura yopilmasin */
function keepKeyboard(e: { preventDefault: () => void; target: EventTarget | null }) {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;
  if (t.closest("[data-pick-list]")) return;
  if (t.closest(FIELD_SEL)) {
    return;
  }
  if (
    t.closest(
      "button, .ant-switch, [role='switch'], .ant-upload, label, a",
    )
  ) {
    e.preventDefault();
  }
}

function PickList({
  items,
  value,
  onChange,
  placeholder,
  loading,
  disabled,
  emptyText,
  searchable = true,
}: {
  items: { label: string; value: string }[];
  value?: string;
  onChange: (value: string) => void;
  placeholder: string;
  loading?: boolean;
  disabled?: boolean;
  emptyText?: string;
  searchable?: boolean;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const openedAtRef = useRef(0);
  const listTouch = useRef<{
    pointerId: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const selected = items.find((item) => item.value === value);
  const query = q.trim().toLowerCase();
  const filtered =
    searchable && query
      ? items.filter((item) => item.label.toLowerCase().includes(query))
      : items;
  const visible = searchable ? filtered.slice(0, 100) : filtered;

  const openList = () => {
    if (open) return;
    openedAtRef.current = Date.now();
    listTouch.current = null;
    setOpen(true);
    setQ("");
  };

  const selectItem = (itemValue: string) => {
    if (Date.now() - openedAtRef.current < 280) return;
    if (listTouch.current?.moved) return;
    onChange(itemValue);
    setOpen(false);
    setQ("");
    window.setTimeout(() => {
      inputRef.current?.blur();
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
    }, 0);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (wrapRef.current?.contains(target)) return;
      if (target.closest("[data-addcar-footer]")) return;
      setOpen(false);
      setQ("");
    };
    document.addEventListener("pointerdown", onDoc);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={`relative ${disabled ? "pointer-events-none opacity-50" : ""}`}
    >
      {searchable ? (
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          value={open ? q : selected?.label ?? ""}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onFocus={openList}
          onClick={openList}
          onChange={(e) => {
            setOpen(true);
            setQ(e.target.value);
          }}
          className="h-11 w-full rounded-xl border border-[#d7e8dd] bg-white px-3 pr-10 text-[16px] text-[#1f2d25] outline-none ring-0 placeholder:text-[#9aa59e] focus:border-[#00863e]"
        />
      ) : (
        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => (open ? setOpen(false) : openList())}
          className="flex h-11 w-full items-center rounded-xl border border-[#d7e8dd] bg-white px-3 pr-10 text-left text-[16px] text-[#1f2d25] outline-none focus:border-[#00863e] disabled:opacity-50"
        >
          <span className={selected ? "text-[#1f2d25]" : "text-[#9aa59e]"}>
            {selected?.label ?? placeholder}
          </span>
        </button>
      )}
      {open ? (
        <div
          data-pick-list
          className={`relative z-30 mt-2 overflow-y-auto overscroll-contain rounded-xl border border-[#d7e8dd] bg-white shadow-[0_12px_28px_rgba(16,37,26,0.14)] [-webkit-overflow-scrolling:touch] ${
            searchable ? "max-h-[min(32dvh,220px)]" : "max-h-[min(48dvh,360px)]"
          }`}
          style={{ touchAction: "pan-y" }}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => {
            const touch = listTouch.current;
            if (!touch || touch.pointerId !== e.pointerId) return;
            if (Math.abs(e.clientY - touch.y) > TAP_MOVE_PX) touch.moved = true;
          }}
          onPointerCancel={() => {
            listTouch.current = null;
          }}
        >
          {loading ? (
            <p className="m-0 px-3 py-4 text-sm text-[#6d7a73]">{t("nav.loading")}</p>
          ) : filtered.length === 0 ? (
            <p className="m-0 px-3 py-4 text-sm text-[#6d7a73]">
              {emptyText || t("search.empty")}
            </p>
          ) : (
            visible.map((item) => {
              const active = item.value === value;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  key={item.value}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.pointerType !== "touch") e.preventDefault();
                    listTouch.current = {
                      pointerId: e.pointerId,
                      y: e.clientY,
                      moved: false,
                    };
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    selectItem(item.value);
                  }}
                  className={`flex w-full cursor-pointer items-center border-b border-[#eef2f0] px-3 py-2.5 text-left text-[15px] last:border-b-0 ${
                    active
                      ? "bg-[#eaf6ef] font-semibold text-[#00863e]"
                      : "bg-white text-[#1f2d25]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}

function Chip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={`touch-manipulation rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
        active
          ? "border-[#00863e] bg-[#00863e] text-white shadow-[0_6px_14px_rgba(0,134,62,0.22)]"
          : "border-[#d8e0db] bg-white text-[#1f2d25] hover:border-[#00863e]/50"
      }`}
    >
      {children}
    </button>
  );
}

function BotBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#00863e] text-white shadow-[0_4px_10px_rgba(0,134,62,0.25)]">
        <Sparkles className="h-3.5 w-3.5" />
      </div>
      <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-[#e6ebe8] bg-white px-3.5 py-2.5 text-[15px] font-semibold text-[#1f2d25] shadow-sm">
        {children}
      </div>
    </div>
  );
}

function UserBubble({
  text,
  onEdit,
}: {
  text: string;
  onEdit: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-[#dff3ff] px-3.5 py-2.5 text-[15px] font-semibold text-[#12323f]">
        {text}
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b6b64] hover:text-[#00863e]"
      >
        {t("pd.edit")}
        <Link2 className="h-3 w-3" />
      </button>
    </div>
  );
}

export default function AddCar() {
  const { t, locale } = useLocale();
  const { message } = App.useApp();
  const { user, apiUser } = useUser();
  const companyPhoneRaw =
    apiUser?.company?.phone || user?.phone || "";
  const companyPhoneDisplay = formatUzPhoneDisplay(companyPhoneRaw);

  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<Draft>({
    transmission: "Avtomat",
    fuels: ["Benzin"],
    seats: 5,
    airCondition: true,
    minDays: 1,
    dailyKmLimit: undefined,
    licenseRequired: true,
    deliveryAvailable: false,
    phone: companyPhoneDisplay || undefined,
  });
  const [depositEnabled, setDepositEnabled] = useState(false);
  const [hourlyEnabled, setHourlyEnabled] = useState(false);
  const [kmLimitEnabled, setKmLimitEnabled] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [saving, setSaving] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const {
    data: brandsData,
    isLoading: brandsLoading,
    isError: brandsError,
  } = useBrands({
    limit: 500,
  });
  const brands = useMemo(() => brandsData?.items ?? [], [brandsData?.items]);
  const [selectedBrandId, setSelectedBrandId] = useState<string | undefined>();
  const { data: modelsData, isLoading: modelsLoading } = useBrandModels(
    selectedBrandId,
    { limit: 1000 },
  );
  const models = useMemo(() => modelsData?.items ?? [], [modelsData?.items]);
  const { data: categoriesData = [] } = useCategories();
  const { data: regionsData = [], isLoading: regionsLoading } = useRegions();
  const [selectedRegionId, setSelectedRegionId] = useState<string | undefined>();
  const { data: districtsData = [], isLoading: districtsLoading } =
    useDistricts(selectedRegionId);
  const createCar = useCreateCar();
  const updateCar = useUpdateCar();

  /** Xaritada manzil tanlanganda viloyat/tuman/ko‘chani avtomatik to‘ldirish */
  const applyResolvedLocation = async (location: ResolvedLocation) => {
    const street = location.displayName?.trim();
    if (street) {
      setDraft((d) => ({ ...d, address: street }));
    }

    const region = resolveRegion(regionsData, location);
    if (!region) return;

    setSelectedRegionId(region.id);
    setDraft((d) => ({
      ...d,
      regionId: region.id,
      districtId: undefined,
      address: street || d.address,
    }));

    try {
      const districts = await fetchStaticDistricts<District>(region.id);
      const district = matchByName(districts, [location.district, location.city]);
      if (district) {
        setDraft((d) => ({ ...d, districtId: district.id }));
      }
    } catch {
      // Tarmoq xatosi — viloyat tanlangan holicha qoladi
    }
  };

  const params = useParams();
  const router = useRouter();
  const id = params.id as string | undefined;
  const isEdit = Boolean(id);
  const {
    data: apiEditingCar,
    isLoading: editLoading,
    isError: editError,
    isFetched: editFetched,
  } = useMyCar(isEdit ? id : undefined);
  const editingCar = useMemo(
    () => (apiEditingCar ? mapApiCarToUi(apiEditingCar) : undefined),
    [apiEditingCar],
  );
  const hydratedCarIdRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const hydratedPlaceRef = useRef(false);

  // Yangi e'lon: kompaniya telefoni kelganda to‘ldirish (foydalanuvchi o‘zgartirmagan bo‘lsa)
  useEffect(() => {
    if (isEdit || phoneTouched || !companyPhoneDisplay) return;
    setDraft((d) => ({ ...d, phone: d.phone || companyPhoneDisplay }));
  }, [companyPhoneDisplay, isEdit, phoneTouched]);

  // Keyingi mashina: oxirgi saqlangan manzilni avtomatik qo‘yish
  useEffect(() => {
    if (isEdit || hydratedPlaceRef.current) return;
    if (!regionsData.length) return;
    const saved = loadLastCarPlace(user?.id);
    if (!saved) {
      hydratedPlaceRef.current = true;
      return;
    }
    if (saved.regionId && !regionsData.length) return;
    hydratedPlaceRef.current = true;
    if (saved.regionId) setSelectedRegionId(saved.regionId);
    setDraft((d) => ({
      ...d,
      regionId: saved.regionId || d.regionId,
      districtId: saved.districtId || d.districtId,
      address: saved.address || d.address,
      lat: saved.lat ?? d.lat,
      lng: saved.lng ?? d.lng,
      description: d.description || saved.description,
      rules: d.rules || saved.rules,
    }));
  }, [isEdit, regionsData, user?.id]);

  useEffect(() => {
    if (!isEdit || !id) {
      hydratedCarIdRef.current = null;
      return;
    }
    if (editLoading || brandsLoading) return;

    if (editFetched && (editError || !apiEditingCar)) {
      message.error(t("add.notFound"));
      router.replace("/profile/owner/moshinalarim");
      return;
    }

    if (!apiEditingCar || !editingCar) return;
    if (hydratedCarIdRef.current === apiEditingCar.id) return;
    hydratedCarIdRef.current = apiEditingCar.id;

    const brand = brands.find(
      (b) => b.name.toLowerCase() === apiEditingCar.brand.toLowerCase(),
    );
    if (brand) setSelectedBrandId(brand.id);

    const regionId = apiEditingCar.region?.id;
    if (regionId) setSelectedRegionId(regionId);

    const images = (editingCar.images ?? []).map((img, index) => ({
      uid: `edit-${apiEditingCar.id}-${index}`,
      name: `image-${index}`,
      status: "done" as const,
      url: img.url || img.thumbUrl,
    }));

    setDraft({
      brand: editingCar.brand,
      model: editingCar.model,
      year: editingCar.year,
      categoryId: apiEditingCar.category?.id,
      number: editingCar.number
        ? plateDigitsOnly(String(editingCar.number))
        : undefined,
      transmission:
        TRANSMISSION_LABEL[editingCar.transmission] || editingCar.transmission,
      fuels: (() => {
        const list = (
          editingCar.fuels?.length
            ? editingCar.fuels
            : [FUEL_LABEL[editingCar.fuel] || editingCar.fuel]
        ).filter(Boolean);
        return list.length ? list : ["Benzin"];
      })(),
      engine:
        editingCar.engine != null && Number(editingCar.engine) > 0
          ? String(editingCar.engine)
          : undefined,
      seats: editingCar.seats ?? 5,
      airCondition: editingCar.airCondition ?? true,
      regionId,
      districtId: apiEditingCar.district?.id,
      address: editingCar.address,
      lat: apiEditingCar.lat ?? undefined,
      lng: apiEditingCar.lng ?? undefined,
      price: editingCar.price,
      regionPrice: editingCar.regionPrice || undefined,
      hourlyPrice: editingCar.hourlyPrice || undefined,
      deposit: editingCar.deposit || undefined,
      minDays: editingCar.minDays ?? 1,
      dailyKmLimit:
        editingCar.dailyKmLimit && editingCar.dailyKmLimit > 0
          ? Number(editingCar.dailyKmLimit)
          : undefined,
      licenseRequired: editingCar.licenseRequired !== false,
      deliveryAvailable: Boolean(editingCar.deliveryAvailable),
      description: editingCar.description,
      rules: editingCar.rules,
      phone: editingCar.phone
        ? formatUzPhoneDisplay(String(editingCar.phone))
        : companyPhoneDisplay || undefined,
    });
    setDepositEnabled(Boolean(editingCar.deposit));
    setHourlyEnabled(Boolean(editingCar.hourlyPrice && editingCar.hourlyPrice > 0));
    setKmLimitEnabled(Boolean(editingCar.dailyKmLimit && editingCar.dailyKmLimit > 0));
    setFileList(images);
    setPhoneTouched(true);
    setStepIndex(0);
  }, [
    apiEditingCar,
    brands,
    brandsLoading,
    companyPhoneDisplay,
    editError,
    editFetched,
    editLoading,
    editingCar,
    id,
    isEdit,
    message,
    router,
  ]);

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const tapStartRef = useRef<{
    x: number;
    y: number;
    skipDismiss: boolean;
  } | null>(null);

  useEffect(() => {
    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    if (!isMobile) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("add-car-open");

    const isField = (el: EventTarget | null) => isFieldTarget(el);

    const lockPageScroll = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!isField(event.target)) return;
      setKeyboardOpen(true);
      lockPageScroll();
      requestAnimationFrame(lockPageScroll);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isField(document.activeElement)) {
          setKeyboardOpen(false);
          lockPageScroll();
          requestAnimationFrame(() => {
            const scroller = scrollRef.current;
            const current = scroller?.querySelector("[data-addcar-current]");
            if (current instanceof HTMLElement) {
              current.scrollIntoView({ block: "start", inline: "nearest" });
            }
          });
        }
      }, 80);
    };

    let padShrinkTimer = 0;
    const resetShell = () => {
      const scroller = scrollRef.current;
      const footer = footerRef.current;
      const shell = shellRef.current;
      if (scroller) scroller.style.paddingBottom = "16px";
      if (footer) {
        footer.style.transform = "";
        footer.style.paddingBottom = "";
      }
      if (shell) {
        shell.style.top = "";
        shell.style.bottom = "";
      }
    };
    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const scroller = scrollRef.current;
      const footer = footerRef.current;
      const shell = shellRef.current;
      if (inset > 80) {
        window.clearTimeout(padShrinkTimer);
        document.body.classList.add("keyboard-open");
        lockPageScroll();
        if (shell) {
          shell.style.top = `${Math.max(0, Math.round(vv.offsetTop))}px`;
          shell.style.bottom = `${Math.round(inset)}px`;
        }
        if (footer) {
          footer.style.transform = "";
          footer.style.paddingBottom = "8px";
        }
        if (scroller) scroller.style.paddingBottom = "16px";
        requestAnimationFrame(() => {
          const focused = document.activeElement;
          if (focused instanceof HTMLElement) {
            focused.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        });
        return;
      }
      padShrinkTimer = window.setTimeout(() => {
        const now = window.visualViewport;
        const nowInset = now
          ? Math.max(0, window.innerHeight - now.height - now.offsetTop)
          : 0;
        if (nowInset > 80) return;
        document.body.classList.remove("keyboard-open");
        resetShell();
      }, 400);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("scroll", syncViewport);
    syncViewport();
    return () => {
      window.clearTimeout(padShrinkTimer);
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove("add-car-open");
      document.body.classList.remove("keyboard-open");
      resetShell();
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("scroll", syncViewport);
    };
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const current = scroller.querySelector("[data-addcar-current]");
    if (current instanceof HTMLElement) {
      current.scrollIntoView({ block: "start", inline: "nearest" });
      return;
    }
    scroller.scrollTop = scroller.scrollHeight;
  }, [stepIndex]);

  const step = STEPS[stepIndex];
  const progress = ((stepIndex + 1) / STEPS.length) * 100;
  const hideThreadForKeyboard =
    step.id === "look" ||
    step.id === "tech" ||
    step.id === "engine" ||
    step.id === "place" ||
    step.id === "price" ||
    step.id === "phone" ||
    step.id === "extra" ||
    (keyboardOpen && (step.id === "brand" || step.id === "model"));

  const regionName = regionsData.find((r) => r.id === draft.regionId);
  const districtName = districtsData.find((d) => d.id === draft.districtId);

  const answerText = (sid: StepId): string | null => {
    switch (sid) {
      case "brand": {
        if (!draft.brand) return null;
        const cat = categoriesData.find((c) => c.id === draft.categoryId);
        const catName = cat ? categoryLabel(cat, locale, t) : "";
        return catName
          ? `${brandLabel(draft.brand)} · ${catName}`
          : brandLabel(draft.brand);
      }
      case "model":
        return draft.model || null;
      case "year":
        return draft.year ? String(draft.year) : null;
      case "look":
        return draft.number || t("add.skipped");
      case "tech": {
        const gear = GEAR_OPTIONS.find((x) => x.value === draft.transmission);
        const fuels = (draft.fuels ?? [])
          .map((value) => {
            const opt = FUEL_OPTIONS.find((x) => x.value === value);
            return opt ? t(opt.key) : value;
          })
          .filter(Boolean);
        return [
          gear ? t(gear.key) : draft.transmission,
          fuels.join(" · ") || null,
          t("add.seatsTech", { n: draft.seats ?? 5 }),
          `${t("add.ac")}: ${draft.airCondition ? t("add.yes") : t("add.no")}`,
        ]
          .filter(Boolean)
          .join(" · ");
      }
      case "engine":
        return draft.engine ? t("add.engineL", { n: draft.engine }) : null;
      case "place": {
        if (!draft.regionId) return null;
        return [
          regionName ? localizedName(regionName, locale) : "",
          districtName ? localizedName(districtName, locale) : "",
          draft.address,
        ]
          .filter(Boolean)
          .join(", ");
      }
      case "price":
        return draft.price != null
          ? `${formatMoneyAmount(draft.price)} ${t("add.somDay")}${
              draft.regionPrice != null
                ? ` · ${t("car.regionPrice")} ${formatMoneyAmount(draft.regionPrice)}`
                : ""
            }${
              hourlyEnabled && draft.hourlyPrice != null
                ? ` · ${t("car.hourly")} ${formatMoneyAmount(draft.hourlyPrice)}`
                : ` · ${t("details.noHourly")}`
            }`
          : null;
      case "terms": {
        const parts = [
          draft.licenseRequired ? t("add.licenseOn") : t("car.bezPrava"),
          kmLimitEnabled && draft.dailyKmLimit
            ? t("add.kmPerDay", { n: draft.dailyKmLimit })
            : t("car.unlimited"),
          depositEnabled && draft.deposit
            ? t("add.depositAmt", { n: formatMoneyAmount(draft.deposit) })
            : t("car.noDeposit"),
          draft.deliveryAvailable ? t("add.deliveryOn") : t("add.deliveryOff"),
        ];
        return parts.join(" · ");
      }
      case "photos":
        return fileList.length ? t("add.photosN", { n: fileList.length }) : null;
      case "phone":
        return draft.phone ? `+998 ${draft.phone}` : null;
      case "extra":
        return draft.description || draft.rules ? t("add.added") : t("add.skipped");
      default:
        return null;
    }
  };

  const canContinue = (): boolean => {
    switch (step.id) {
      case "brand":
        return Boolean(draft.brand && draft.categoryId);
      case "model":
        return Boolean(draft.model);
      case "year":
        return Boolean(draft.year);
      case "look":
        return true;
      case "tech":
        return Boolean(draft.transmission && (draft.fuels?.length ?? 0) >= 1);
      case "engine":
        return Number(draft.engine) > 0;
      case "place":
        return Boolean(draft.regionId && draft.districtId);
      case "price":
        return (
          draft.price != null &&
          Number(draft.price) >= 1000 &&
          draft.regionPrice != null &&
          Number(draft.regionPrice) >= 1000 &&
          (!hourlyEnabled ||
            (draft.hourlyPrice != null && Number(draft.hourlyPrice) >= 1000))
        );
      case "terms":
        return true;
      case "photos":
        return fileList.length >= 1;
      case "phone":
        return Boolean(draft.phone && uzPhoneComplete(draft.phone));
      case "extra":
        return true;
      default:
        return false;
    }
  };

  const goNext = () => {
    if (!canContinue()) {
      message.warning(t("add.needField"));
      return;
    }
    if (stepIndex < STEPS.length - 1) setStepIndex((i) => i + 1);
  };

  const advancingRef = useRef(false);
  const runContinue = (event?: {
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }) => {
    const closeKeyboardFirst = step.id === "look" || step.id === "engine";
    if (!closeKeyboardFirst) {
      event?.preventDefault?.();
    }
    event?.stopPropagation?.();
    if (advancingRef.current || saving) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    if (!canContinue()) {
      message.warning(t("add.needField"));
      return;
    }
    advancingRef.current = true;
    if (closeKeyboardFirst) {
      setKeyboardOpen(false);
      window.setTimeout(() => {
        setStepIndex((i) => (i < STEPS.length - 1 ? i + 1 : i));
        advancingRef.current = false;
      }, 320);
      return;
    }
    goNext();
    window.setTimeout(() => {
      advancingRef.current = false;
    }, 400);
  };

  const dismissKeyboard = (event: { target: EventTarget | null }) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (
      target.closest(
        `${FIELD_SEL}, button, a, label, [data-addcar-footer], [data-pick-list], .ant-upload, .ant-select, [role='button'], [role='option']`,
      )
    ) {
      return;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  };

  const goBack = () => {
    if (stepIndex === 0) {
      router.push("/profile/owner/moshinalarim");
      return;
    }
    setStepIndex((i) => i - 1);
  };

  const jumpTo = (i: number) => setStepIndex(i);

  const buildPayload = async () => {
    const imageUrls: string[] = [];
    for (const file of fileList) {
      if (file.url && !file.originFileObj) {
        imageUrls.push(file.url);
        continue;
      }
      const raw = file.originFileObj as File | undefined;
      if (raw) {
        const okType = /^image\/(jpeg|jpg|png|webp|avif)$/i.test(raw.type);
        if (!okType) throw new Error(t("add.badImage"));
        if (raw.size <= 0 || raw.size > 8 * 1024 * 1024) {
          throw new Error(t("add.imageSize"));
        }
        imageUrls.push(await uploadImageFile(raw));
      }
    }

    return {
      brand: String(draft.brand),
      model: String(draft.model),
      year: Number(draft.year),
      plateNumber: draft.number
        ? plateDigitsOnly(String(draft.number)) || undefined
        : undefined,
      categoryId: draft.categoryId ? String(draft.categoryId) : undefined,
      fuelType: FUEL_MAP[String(draft.fuels?.[0])] || "BENZIN",
      fuelTypes: (draft.fuels ?? [])
        .map((value) => FUEL_MAP[String(value)])
        .filter(Boolean)
        .slice(0, 3),
      transmission: TRANSMISSION_MAP[String(draft.transmission)] || "AVTOMAT",
      engineVolume:
        Number(draft.engine) > 0 ? Number(draft.engine) : undefined,
      seats: draft.seats != null ? Number(draft.seats) : 5,
      airCondition: Boolean(draft.airCondition),
      regionId: String(draft.regionId),
      districtId: draft.districtId ? String(draft.districtId) : undefined,
      address: draft.address ? String(draft.address) : undefined,
      lat: validCoord(draft.lat, 90),
      lng: validCoord(draft.lng, 180),
      dailyPrice: Number(draft.price),
      regionDailyPrice: Number(draft.regionPrice),
      hourlyPrice:
        hourlyEnabled &&
        draft.hourlyPrice != null &&
        Number(draft.hourlyPrice) > 0
          ? Number(draft.hourlyPrice)
          : null,
      licenseRequired: draft.licenseRequired !== false,
      deliveryAvailable: Boolean(draft.deliveryAvailable),
      deposit:
        depositEnabled && draft.deposit != null && Number(draft.deposit) > 0
          ? Number(draft.deposit)
          : null,
      minDays: 1,
      dailyKmLimit:
        kmLimitEnabled &&
        draft.dailyKmLimit != null &&
        Number(draft.dailyKmLimit) > 0
          ? Number(draft.dailyKmLimit)
          : null,
      rules: draft.rules ? String(draft.rules) : undefined,
      description: draft.description ? String(draft.description) : undefined,
      phone: draft.phone ? toE164Uz(String(draft.phone)) || undefined : undefined,
      imageUrls,
    };
  };

  const onSubmit = async () => {
    if (!canContinue()) {
      message.warning(t("add.phoneBad"));
      return;
    }
    // oxirgi qadamdan oldin asosiy maydonlar
    for (let i = 0; i < STEPS.length - 1; i++) {
      const prev = answerText(STEPS[i].id);
      if (STEPS[i].id === "extra") continue;
      if (!prev && STEPS[i].id !== "look") {
        // look (plate) ixtiyoriy
      }
    }
    if (!draft.brand || !draft.model || !draft.year) {
      message.error(t("add.incomplete"));
      setStepIndex(0);
      return;
    }
    if (fileList.length < 1) {
      message.error(t("add.photosReq"));
      setStepIndex(STEPS.findIndex((s) => s.id === "photos"));
      return;
    }
    if (
      !draft.regionId ||
      !draft.districtId ||
      draft.price == null ||
      draft.regionPrice == null
    ) {
      message.error(t("add.needPlacePrice"));
      return;
    }
    if (!draft.phone || !uzPhoneComplete(draft.phone)) {
      message.error(t("add.phoneFull"));
      setStepIndex(STEPS.findIndex((s) => s.id === "phone"));
      return;
    }

    try {
      setSaving(true);
      const payload = await buildPayload();
      const save = (data: typeof payload) =>
        isEdit && id
          ? updateCar.mutateAsync({ id, payload: data })
          : createCar.mutateAsync(data);

      try {
        await save(payload);
      } catch (error: unknown) {
        if (!isUnsupportedCoordinateError(error)) throw error;
        // Server hali lat/lng maydonini bilmaydi (eski deploy) — koordinatasiz qayta yuboramiz
        const fallback = { ...payload };
        delete fallback.lat;
        delete fallback.lng;
        await save(fallback);
        message.warning(t("add.coordWarn"));
      }

      saveLastCarPlace(user?.id, {
        ...(draft.regionId
          ? {
              regionId: draft.regionId,
              districtId: draft.districtId,
              address: draft.address,
              lat: draft.lat,
              lng: draft.lng,
            }
          : {}),
        description: draft.description,
        rules: draft.rules,
      });

      message.success(isEdit ? t("add.updated") : t("add.created"));
      router.push("/profile/owner/moshinalarim");
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, t("add.saveFail")));
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && editLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-lg font-semibold text-[#00863e]">{t("nav.loading")}</p>
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className="mx-auto flex w-full max-w-lg flex-col overflow-hidden bg-[var(--h-bg)] max-sm:fixed max-sm:inset-x-0 max-sm:top-[var(--rento-nav-h,56px)] max-sm:bottom-0 max-sm:z-40 max-sm:max-w-none sm:h-[calc(100dvh-7rem)] sm:max-h-[calc(100dvh-7rem)] sm:rounded-2xl sm:border sm:border-[var(--h-line)] sm:bg-[var(--h-card)] sm:shadow-[0_8px_24px_rgba(16,37,26,0.06)] lg:relative lg:top-auto"
    >
      {/* Header */}
      <header className="shrink-0 border-b border-[var(--h-line)] bg-[var(--h-card)] px-3 py-1.5 sm:rounded-t-2xl">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goBack();
            }}
            className="relative z-10 flex h-8 w-8 touch-manipulation items-center justify-center rounded-full text-[var(--h-ink)] hover:bg-[var(--h-green-soft)]"
            aria-label={t("book.back")}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-center text-[13px] font-bold leading-tight text-[var(--h-ink)]">
            {isEdit ? t("pd.edit") : t("add.post")}
            <span className="ml-1.5 font-medium text-[#7a8780]">
              {stepIndex + 1}/{STEPS.length}
            </span>
          </h1>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              router.push("/profile/owner/moshinalarim");
            }}
            className="relative z-10 flex h-8 w-8 touch-manipulation items-center justify-center rounded-full text-[var(--h-ink)] hover:bg-[var(--h-green-soft)]"
            aria-label={t("search.close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#e8eeea]">
          <div
            className="h-full rounded-full bg-[#00863e] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {/* Chat thread */}
      <div
        ref={scrollRef}
        onPointerDown={(event) => {
          tapStartRef.current = {
            x: event.clientX,
            y: event.clientY,
            skipDismiss: isFieldTarget(event.target),
          };
        }}
        onPointerUp={(event) => {
          const start = tapStartRef.current;
          tapStartRef.current = null;
          if (!start || start.skipDismiss) return;
          const moved = Math.hypot(
            event.clientX - start.x,
            event.clientY - start.y,
          );
          if (moved > TAP_MOVE_PX) return;
          dismissKeyboard(event);
        }}
        onPointerCancel={() => {
          tapStartRef.current = null;
        }}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pt-1.5 pb-3 [-webkit-overflow-scrolling:touch]"
        style={{ paddingBottom: 16 }}
      >
        {!hideThreadForKeyboard
          ? STEPS.slice(0, stepIndex).map((s, i) => {
              const text = answerText(s.id);
              if (!text) return null;
              return (
                <div key={s.id} className="space-y-2">
                  <BotBubble>{t(s.q)}</BotBubble>
                  <UserBubble text={text} onEdit={() => jumpTo(i)} />
                </div>
              );
            })
          : null}

        <div
          data-addcar-current
          className="space-y-3"
          onMouseDown={keepKeyboard}
          onPointerDown={keepKeyboard}
        >
          <BotBubble>{t(step.q)}</BotBubble>

          {/* Step body */}
          {step.id === "brand" && (
            <div className="rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <PickList
                loading={brandsLoading}
                placeholder={t("add.pickBrand")}
                value={draft.brand}
                emptyText={
                  brandsError ? t("add.brandsFail") : t("add.brandEmpty")
                }
                items={brands.map((b) => ({
                  label: brandLabel(b.name),
                  value: b.name,
                }))}
                onChange={(value) => {
                  const found = brands.find((b) => b.name === value);
                  setSelectedBrandId(found?.id);
                  setDraft((d) => ({
                    ...d,
                    brand: value,
                    model: undefined,
                  }));
                }}
              />
              <div className="mt-3">
                <p className="mb-2 text-xs font-semibold text-[#6d7a73]">
                  {t("add.category")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {categoriesData.map((c) => (
                    <Chip
                      key={c.id}
                      active={draft.categoryId === c.id}
                      onClick={() =>
                        setDraft((d) => ({ ...d, categoryId: c.id }))
                      }
                    >
                      {categoryLabel(c, locale, t)}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step.id === "model" && (
            <div className="rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <PickList
                loading={modelsLoading}
                disabled={!selectedBrandId}
                placeholder={
                  selectedBrandId ? t("add.pickModel") : t("add.pickBrandFirst")
                }
                emptyText={t("add.modelEmpty")}
                value={draft.model}
                items={models.map((m) => ({
                  label: m.name,
                  value: m.name,
                }))}
                onChange={(value) =>
                  setDraft((d) => ({ ...d, model: value }))
                }
              />
            </div>
          )}

          {step.id === "year" && (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 16 }, (_, i) => 2026 - i).map((year) => (
                <Chip
                  key={year}
                  active={draft.year === year}
                  onClick={() => setDraft((d) => ({ ...d, year }))}
                >
                  {year}
                </Chip>
              ))}
            </div>
          )}

          {step.id === "look" && (
            <div className="scroll-mb-4 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                {t("add.plate")}
              </p>
              <Input
                size="large"
                placeholder="01A777AA"
                maxLength={8}
                value={draft.number}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    number: plateDigitsOnly(e.target.value),
                  }))
                }
              />
            </div>
          )}

          {step.id === "tech" && (
            <div className="space-y-4 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#6d7a73]">
                  {t("add.gear")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {GEAR_OPTIONS.map((opt) => (
                    <Chip
                      key={opt.value}
                      active={draft.transmission === opt.value}
                      onClick={() =>
                        setDraft((d) => ({ ...d, transmission: opt.value }))
                      }
                    >
                      {t(opt.key)}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                  {t("add.fuel")}
                </p>
                <p className="mb-2 text-[11px] leading-4 text-[#8d9892]">
                  {t("add.fuelHint")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {FUEL_OPTIONS.map((opt) => {
                    const selected = (draft.fuels ?? []).includes(opt.value);
                    return (
                      <Chip
                        key={opt.value}
                        active={selected}
                        onClick={() => {
                          const current = draft.fuels ?? [];
                          if (selected) {
                            const next = current.filter((v) => v !== opt.value);
                            if (!next.length) return;
                            setDraft((d) => ({ ...d, fuels: next }));
                            return;
                          }
                          if (current.length >= 3) {
                            message.warning(t("add.fuelMax"));
                            return;
                          }
                          setDraft((d) => ({
                            ...d,
                            fuels: [...(d.fuels ?? []), opt.value],
                          }));
                        }}
                      >
                        {t(opt.key)}
                      </Chip>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-[#6d7a73]">
                  {t("add.seats")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[2, 4, 5, 6, 7].map((n) => (
                    <Chip
                      key={n}
                      active={draft.seats === n}
                      onClick={() => setDraft((d) => ({ ...d, seats: n }))}
                    >
                      {t("add.seatsN", { n })}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-[#6d7a73]">
                  {t("add.ac")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Chip
                    active={draft.airCondition === true}
                    onClick={() =>
                      setDraft((d) => ({ ...d, airCondition: true }))
                    }
                  >
                    {t("add.yes")}
                  </Chip>
                  <Chip
                    active={draft.airCondition === false}
                    onClick={() =>
                      setDraft((d) => ({ ...d, airCondition: false }))
                    }
                  >
                    {t("add.no")}
                  </Chip>
                </div>
              </div>
            </div>
          )}

          {step.id === "engine" && (
            <div className="rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                {t("add.engine")}
              </p>
              <Input
                size="large"
                inputMode="numeric"
                placeholder={t("add.enginePh")}
                suffix="L"
                className="!w-[100px]"
                style={{ width: 100 }}
                value={draft.engine ?? ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
                  if (raw === "") {
                    setDraft((d) => ({ ...d, engine: "" }));
                    return;
                  }
                  if (/^\d{2}$/.test(raw)) {
                    setDraft((d) => ({ ...d, engine: `${raw[0]}.${raw[1]}` }));
                    return;
                  }
                  if (!/^\d(\.\d?)?$/.test(raw)) return;
                  setDraft((d) => ({ ...d, engine: raw }));
                }}
              />
            </div>
          )}

          {step.id === "place" && (
            <div className="space-y-3 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <PickList
                searchable={false}
                loading={regionsLoading}
                placeholder={t("add.region")}
                emptyText={t("add.regionEmpty")}
                value={draft.regionId}
                items={regionsData.map((x) => ({
                  label: localizedName(x, locale),
                  value: x.id,
                }))}
                onChange={(value) => {
                  setSelectedRegionId(value);
                  setDraft((d) => ({
                    ...d,
                    regionId: value,
                    districtId: undefined,
                  }));
                }}
              />
              <PickList
                searchable={false}
                loading={districtsLoading}
                disabled={!selectedRegionId}
                placeholder={
                  selectedRegionId ? t("add.district") : t("add.regionFirst")
                }
                emptyText={t("add.districtEmpty")}
                value={draft.districtId}
                items={districtsData.map((x) => ({
                  label: localizedName(x, locale),
                  value: x.id,
                }))}
                onChange={(value) =>
                  setDraft((d) => ({ ...d, districtId: value }))
                }
              />
              <Input
                size="large"
                placeholder={t("add.street")}
                value={draft.address}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, address: e.target.value }))
                }
              />
              <LocationPicker
                value={
                  draft.lat != null && draft.lng != null
                    ? { lat: draft.lat, lng: draft.lng }
                    : null
                }
                onChange={(value) =>
                  setDraft((d) => ({ ...d, lat: value.lat, lng: value.lng }))
                }
                address={draft.address}
                onAddressChange={(value) =>
                  setDraft((d) => ({ ...d, address: value || undefined }))
                }
                onPlaceResolved={(location) => {
                  void applyResolvedLocation(location);
                }}
              />
            </div>
          )}

          {step.id === "price" && (
            <div className="space-y-3 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                  {t("add.priceDaySom")}
                </p>
                <InputNumber
                  size="large"
                  className="w-full"
                  controls={false}
                  min={1000}
                  placeholder={t("add.pricePh")}
                  onPointerDown={(e) => e.stopPropagation()}
                  value={draft.price}
                  formatter={(value) =>
                    value
                      ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
                      : ""
                  }
                  parser={(value) =>
                    Number(value?.replace(/\s/g, "") || 0) as unknown as 1000
                  }
                  onChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      price: v == null ? undefined : Number(v),
                    }))
                  }
                />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                  {t("add.priceRegion")}
                </p>
                <InputNumber
                  size="large"
                  className="w-full"
                  controls={false}
                  min={1000}
                  placeholder={t("add.pricePh")}
                  onPointerDown={(e) => e.stopPropagation()}
                  value={draft.regionPrice}
                  formatter={(value) =>
                    value
                      ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
                      : ""
                  }
                  parser={(value) =>
                    Number(value?.replace(/\s/g, "") || 0) as unknown as 1000
                  }
                  onChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      regionPrice: v == null ? undefined : Number(v),
                    }))
                  }
                />
              </div>
              <div
                className="flex items-center justify-between rounded-xl bg-[#f6faf7] px-3 py-2.5"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1f2d25]">
                    {t("add.priceHour")}
                  </p>
                  <p className="text-[11px] text-[#6d7a73]">
                    {t("add.priceHourOff")}
                  </p>
                </div>
                <Switch
                  checked={hourlyEnabled}
                  onChange={(checked) => {
                    setHourlyEnabled(checked);
                    if (!checked) {
                      setDraft((d) => ({ ...d, hourlyPrice: undefined }));
                    }
                  }}
                />
              </div>
              {hourlyEnabled && (
                <InputNumber
                  size="large"
                  className="w-full"
                  controls={false}
                  min={1000}
                  placeholder={t("add.pricePh")}
                  onPointerDown={(e) => e.stopPropagation()}
                  value={draft.hourlyPrice}
                  formatter={(value) =>
                    value
                      ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
                      : ""
                  }
                  parser={(value) =>
                    Number(value?.replace(/\s/g, "") || 0) as unknown as 1000
                  }
                  onChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      hourlyPrice: v == null ? undefined : Number(v),
                    }))
                  }
                />
              )}
            </div>
          )}

          {step.id === "terms" && (
            <div className="space-y-3 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <div
                className="flex items-center justify-between rounded-xl bg-[#f6faf7] px-3 py-2.5"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1f2d25]">
                    {t("add.license")}
                  </p>
                  <p className="text-[11px] text-[#6d7a73]">
                    {draft.licenseRequired
                      ? t("add.licenseOn")
                      : t("add.licenseOff")}
                  </p>
                </div>
                <Switch
                  checked={draft.licenseRequired}
                  onChange={(checked) =>
                    setDraft((d) => ({ ...d, licenseRequired: checked }))
                  }
                />
              </div>
              <div
                className="flex items-center justify-between rounded-xl bg-[#f6faf7] px-3 py-2.5"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1f2d25]">
                    {t("add.kmLimit")}
                  </p>
                  <p className="text-[11px] text-[#6d7a73]">
                    {t("add.kmLimitOff")}
                  </p>
                </div>
                <Switch
                  checked={kmLimitEnabled}
                  onChange={(checked) => {
                    setKmLimitEnabled(checked);
                    if (!checked) {
                      setDraft((d) => ({ ...d, dailyKmLimit: undefined }));
                    }
                  }}
                />
              </div>
              {kmLimitEnabled && (
                <InputNumber
                  size="large"
                  className="w-full"
                  controls={false}
                  min={1}
                  placeholder={t("add.kmPh")}
                  onPointerDown={(e) => e.stopPropagation()}
                  value={draft.dailyKmLimit}
                  formatter={(value) =>
                    value
                      ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
                      : ""
                  }
                  parser={(value) =>
                    Number(value?.replace(/\s/g, "") || 0) as unknown as 1
                  }
                  onChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      dailyKmLimit:
                        v == null || Number(v) <= 0 ? undefined : Number(v),
                    }))
                  }
                />
              )}
              <div
                className="flex items-center justify-between rounded-xl bg-[#f6faf7] px-3 py-2.5"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1f2d25]">{t("add.deposit")}</p>
                  <p className="text-[11px] text-[#6d7a73]">
                    {t("add.depositOff")}
                  </p>
                </div>
                <Switch
                  checked={depositEnabled}
                  onChange={(checked) => {
                    setDepositEnabled(checked);
                    if (!checked) {
                      setDraft((d) => ({ ...d, deposit: undefined }));
                    }
                  }}
                />
              </div>
              {depositEnabled && (
                <InputNumber
                  size="large"
                  className="w-full"
                  controls={false}
                  min={0}
                  placeholder={t("add.depositPh")}
                  onPointerDown={(e) => e.stopPropagation()}
                  value={draft.deposit}
                  formatter={(value) =>
                    value
                      ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
                      : ""
                  }
                  parser={(value) =>
                    Number(value?.replace(/\s/g, "") || 0) as unknown as 0
                  }
                  onChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      deposit: v == null ? undefined : Number(v),
                    }))
                  }
                />
              )}
              <div
                className="flex items-center justify-between rounded-xl bg-[#f6faf7] px-3 py-2.5"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
              >
                <div>
                  <p className="text-sm font-semibold text-[#1f2d25]">
                    {t("add.delivery")}
                  </p>
                  <p className="text-[11px] text-[#6d7a73]">
                    {draft.deliveryAvailable
                      ? t("add.deliveryOn")
                      : t("add.deliveryOff")}
                  </p>
                </div>
                <Switch
                  checked={draft.deliveryAvailable}
                  onChange={(checked) =>
                    setDraft((d) => ({ ...d, deliveryAvailable: checked }))
                  }
                />
              </div>
            </div>
          )}

          {step.id === "photos" && (
            <div className="rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <p className="mb-3 text-xs leading-5 text-[#6d7a73]">
                {t("add.photosHint")}
                <span className="mt-1 block font-semibold text-[#00863e]">
                  {t("add.photosReq")}
                </span>
              </p>
              <Upload
                listType="picture-card"
                accept="image/*"
                multiple
                maxCount={10}
                fileList={fileList}
                beforeUpload={() => false}
                onChange={({ fileList: newList }) => setFileList(newList)}
              >
                {fileList.length < 10 && (
                  <div className="flex flex-col items-center gap-1">
                    <CloudUploadOutlined className="text-xl text-[#00863e]" />
                    <span className="text-[11px] font-medium">{t("add.upload")}</span>
                  </div>
                )}
              </Upload>
            </div>
          )}

          {step.id === "phone" && (
            <div className="space-y-2 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <p className="text-xs leading-5 text-[#6d7a73]">
                {t("add.phoneHint")}
              </p>
              <Input
                size="large"
                prefix="+998"
                placeholder="93 777 77 77"
                maxLength={12}
                inputMode="numeric"
                value={draft.phone}
                onChange={(e) => {
                  setPhoneTouched(true);
                  setDraft((d) => ({
                    ...d,
                    phone: formatUzPhoneDisplay(e.target.value),
                  }));
                }}
                suffix={
                  <button
                    type="button"
                    className="text-[#00863e]"
                    aria-label={t("pd.edit")}
                    onClick={() => setPhoneTouched(true)}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                }
              />
              {companyPhoneDisplay && draft.phone !== companyPhoneDisplay && (
                <button
                  type="button"
                  className="text-xs font-semibold text-[#00863e]"
                  onClick={() => {
                    setDraft((d) => ({ ...d, phone: companyPhoneDisplay }));
                    setPhoneTouched(false);
                  }}
                >
                  {t("add.phoneReset")}
                </button>
              )}
            </div>
          )}

          {step.id === "extra" && (
            <div className="space-y-3 rounded-2xl border border-[#e6ebe8] bg-white p-3 shadow-sm">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                  {t("add.desc")}
                </p>
                <Input.TextArea
                  rows={4}
                  maxLength={800}
                  placeholder={t("add.descPh")}
                  value={draft.description}
                  onChange={(e) => {
                    const description = e.target.value;
                    setDraft((d) => ({ ...d, description }));
                    if (!isEdit) {
                      saveLastCarPlace(user?.id, { description });
                    }
                  }}
                />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#6d7a73]">
                  {t("add.rules")}
                </p>
                <Input.TextArea
                  rows={8}
                  autoSize={{ minRows: 8, maxRows: 16 }}
                  maxLength={600}
                  placeholder={t("add.rulesPh")}
                  value={draft.rules}
                  onChange={(e) => {
                    const rules = e.target.value;
                    setDraft((d) => ({ ...d, rules }));
                    if (!isEdit) {
                      saveLastCarPlace(user?.id, { rules });
                    }
                  }}
                />
              </div>
              <div className="rounded-xl bg-[#eff8f2] px-3 py-2.5 text-xs leading-5 text-[#2f6b49]">
                <Check className="mr-1 inline h-3.5 w-3.5" />
                {draft.brand && brandLabel(draft.brand)} {draft.model} ·{" "}
                {draft.year} · +998 {draft.phone}
              </div>
            </div>
          )}
        </div>
        <div ref={chatEndRef} />
      </div>

      {/* Klaviatura ochiq — tugma klaviatura tepasida */}
      <div
        ref={footerRef}
        data-addcar-footer
        className="relative z-50 mt-auto shrink-0 border-t border-[#e8ecea] bg-[var(--h-card)] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:rounded-b-2xl"
      >
        {step.id === "extra" ? (
          <Button
            type="primary"
            size="large"
            block
            loading={saving}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!saving) onSubmit();
            }}
            onClick={() => {
              if (!saving) onSubmit();
            }}
            className="!h-12 !rounded-full !border-0 !bg-[#00863e] !text-[15px] !font-bold hover:!bg-[#006f35]"
          >
            {isEdit ? t("pd.save") : t("add.publish")}
          </Button>
        ) : (
          <button
            type="button"
            disabled={!canContinue()}
            onPointerDown={runContinue}
            onClick={runContinue}
            className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-[#00863e] text-[15px] font-bold text-white shadow-[0_8px_18px_rgba(0,134,62,0.22)] transition enabled:active:scale-[0.99] enabled:hover:bg-[#006f35] disabled:cursor-not-allowed disabled:bg-[#a7c4b4]"
          >
            {t("add.continue")}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
