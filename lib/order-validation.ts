export const MAX_QUANTITY = 20;
export const PHONE_ERROR = "Enter a phone number with 7–15 digits and no letters, e.g. +971 50 123 4567.";

export function validPhone(value: string) {
  const phone = value.trim();
  if (phone.length > 30 || !/^\+?(?:[0-9 .-]|\([0-9 ]+\))+$/.test(phone)) return false;
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return digits.length >= 7 && digits.length <= 15 && /[1-9]/.test(digits);
}

export function remainingUnits(items: { productSlug: string; qty: number }[], slug: string) {
  return Math.max(0, MAX_QUANTITY - items.reduce(
    (sum, item) => item.productSlug === slug ? sum + item.qty : sum, 0,
  ));
}
