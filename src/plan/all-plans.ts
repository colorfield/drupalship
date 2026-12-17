import { NEEDS, ORIGINS, SIZES, STARTS, type Plan } from './rules'

/** Every plan a visitor can describe. Used by tests. */
export const ALL_PLANS: Plan[] = SIZES.flatMap((size) =>
  STARTS.flatMap((start) =>
    ORIGINS.flatMap((from) =>
      Array.from({ length: 2 ** NEEDS.length }, (_, bits) => ({
        size,
        start,
        from,
        needs: NEEDS.filter((_, i) => bits & (1 << i)),
      })),
    ),
  ),
)
