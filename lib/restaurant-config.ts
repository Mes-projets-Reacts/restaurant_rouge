export const RESTAURANT_NAME =
  process.env.NEXT_PUBLIC_RESTAURANT_NAME?.trim() || 'Le Nathalie'

// Doit rester aligné avec v_delivery_fee dans la RPC public.create_order
// (supabase/schema.sql et supabase/migrations/20261120_delivery_fee_2000.sql).
export const DELIVERY_FEE = 2000
