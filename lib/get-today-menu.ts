import { supabaseServer } from '@/lib/supabase-server'
import { getDakarDate } from '@/lib/utils'

export type MenuDish = {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
}

export async function getTodayMenu(): Promise<{ today: string; dishes: MenuDish[] }> {
  const today = getDakarDate()

  const { data: dailyMenu, error: menuError } = await supabaseServer
    .from('daily_menus')
    .select('dish_ids')
    .eq('date', today)
    .eq('is_published', true)
    .maybeSingle()

  if (menuError) {
    console.error('Unable to load today menu:', menuError.message)
    return { today, dishes: [] }
  }

  if (!dailyMenu?.dish_ids?.length) {
    return { today, dishes: [] }
  }

  const { data: dishes, error: dishesError } = await supabaseServer
    .from('dishes')
    .select('id, name, description, price, image_url')
    .in('id', dailyMenu.dish_ids)
    .eq('is_available', true)
    .order('name')

  if (dishesError) {
    console.error('Unable to load today dishes:', dishesError.message)
    return { today, dishes: [] }
  }

  return { today, dishes: dishes ?? [] }
}
