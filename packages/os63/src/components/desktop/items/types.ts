/**
 * Desktop Item Types — re-export of the canonical module.
 * The single source of truth lives in `core/desktop-item-types.ts`.
 * This file remains so existing relative imports (`../items/types`, `./types`)
 * keep working without churn.
 */
export * from '../../../core/desktop-item-types'
