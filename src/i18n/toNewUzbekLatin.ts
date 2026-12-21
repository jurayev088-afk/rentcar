/** Yangi o‘zbek lotin: G‘→Ğ, O‘→Ö, Sh→Ş, Ch→Ç */
const MARK = "[''`‘’ʻʼʹ]";

export function toNewUzbekLatin(value: string) {
  return value
    .replace(/Sh/g, "Ş")
    .replace(/SH/g, "Ş")
    .replace(/sh/g, "ş")
    .replace(/Ch/g, "Ç")
    .replace(/CH/g, "Ç")
    .replace(/ch/g, "ç")
    .replace(new RegExp(`G${MARK}`, "g"), "Ğ")
    .replace(new RegExp(`g${MARK}`, "g"), "ğ")
    .replace(new RegExp(`O${MARK}`, "g"), "Ö")
    .replace(new RegExp(`o${MARK}`, "g"), "ö");
}
