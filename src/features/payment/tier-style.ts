/** Màu nhận diện đồng bộ cho 3 gói dịch vụ (FREE xám, PLUS tím, PRO vàng). */
export const TIER_STYLE = {
  FREE: { tag: 'bg-neutral-secondary-medium text-heading', check: 'text-body' },
  PLUS: { tag: 'bg-brand-softer text-fg-brand-strong', check: 'text-fg-brand-strong' },
  PRO: { tag: 'bg-warning-soft text-fg-warning', check: 'text-fg-warning' },
} as const;

export type TierStyleKey = keyof typeof TIER_STYLE;
