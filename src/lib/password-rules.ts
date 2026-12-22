export const MIN_PASSWORD_LENGTH = 8;

export type PasswordChecks = {
  length: boolean;
  letter: boolean;
  digit: boolean;
  symbol: boolean;
};

export function passwordChecks(value: string): PasswordChecks {
  const v = value ?? "";
  return {
    length: v.length >= MIN_PASSWORD_LENGTH,
    letter: /\p{L}/u.test(v),
    digit: /\p{N}/u.test(v),
    symbol: /[^\p{L}\p{N}\s]/u.test(v),
  };
}

export function passwordIsStrong(value: string): boolean {
  const checks = passwordChecks(value);
  return checks.length && checks.letter && checks.digit && checks.symbol;
}
