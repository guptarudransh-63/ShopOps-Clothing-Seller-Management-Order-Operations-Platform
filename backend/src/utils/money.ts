/**
 * Financial calculation utilities to prevent IEEE 754 floating-point errors.
 * All monetary amounts in the database are stored as integers representing cents/paise.
 * Example: INR 599.00 -> 59900 cents.
 */

export function toCents(dollars: number | string): number {
  if (typeof dollars === 'string') {
    dollars = parseFloat(dollars.replace(/[^0-9.-]+/g, '')) || 0;
  }
  return Math.round(dollars * 100);
}

export function toUnits(cents: number): number {
  return cents / 100;
}

export function formatCurrency(cents: number, currency: string = 'INR'): string {
  const amount = toUnits(cents);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function calculateLineTotal(
  unitPriceCents: number,
  quantity: number,
  discountCents: number = 0,
  taxRatePercent: number = 0
): {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
} {
  const subtotalCents = unitPriceCents * quantity;
  const applicableDiscount = Math.min(discountCents, subtotalCents);
  const taxableAmount = subtotalCents - applicableDiscount;
  const taxCents = Math.round(taxableAmount * (taxRatePercent / 100));
  const totalCents = taxableAmount + taxCents;

  return {
    subtotalCents,
    discountCents: applicableDiscount,
    taxCents,
    totalCents,
  };
}
