import type { MessageKey } from "./dictionaries";
import { localizedName, type Locale } from "./locales";

const KEYS: { test: RegExp; key: MessageKey }[] = [
  { test: /elektro|электро/, key: "cat.elektro" },
  { test: /gibrid|гибрид/, key: "cat.gibrid" },
  { test: /premium|премиум/, key: "cat.premium" },
  { test: /byudjet|бюджет/, key: "cat.byudjet" },
  { test: /krossover|кросс/, key: "cat.krossover" },
  { test: /miniven|минивен/, key: "cat.miniven" },
  { test: /kupe|coupé|coupe|купе/, key: "cat.kupe" },
  { test: /sedan|седан/, key: "cat.sedan" },
];

export function categoryLabel(
  item: { name?: string | null; nameUz?: string | null; slug?: string | null },
  locale: Locale,
  t: (key: MessageKey) => string,
) {
  const raw = `${item.slug || ""} ${item.nameUz || ""} ${item.name || ""}`;
  const hit = KEYS.find((row) => row.test.test(raw));
  if (hit) return t(hit.key);
  return localizedName(item, locale);
}
