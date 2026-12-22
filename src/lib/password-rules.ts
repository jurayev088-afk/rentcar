export type PasswordChecks = {
  letter: boolean;
  digit: boolean;
  symbol: boolean;
  letters: number;
  digits: number;
  symbols: number;
};

export function passwordChecks(value: string): PasswordChecks {
  const v = value ?? "";
  const letters = (v.match(/\p{L}/gu) ?? []).length;
  const digits = (v.match(/\p{N}/gu) ?? []).length;
  const symbols = (v.match(/[^\p{L}\p{N}\s]/gu) ?? []).length;
  return {
    letters,
    digits,
    symbols,
    letter: letters >= 1,
    digit: digits >= 6,
    symbol: symbols >= 1,
  };
}

export function passwordIsStrong(value: string): boolean {
  const checks = passwordChecks(value);
  return checks.letter && checks.digit && checks.symbol;
}
