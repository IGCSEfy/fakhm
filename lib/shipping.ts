export const FREE_DELIVERY_THRESHOLD_CENTS = 15_000;
export const STANDARD_DELIVERY_CENTS = 1_500;

export function getDeliveryCents(subtotalCents: number): number {
  return subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS
    ? 0
    : STANDARD_DELIVERY_CENTS;
}

export function getOrderTotalCents(subtotalCents: number): number {
  return subtotalCents + getDeliveryCents(subtotalCents);
}
