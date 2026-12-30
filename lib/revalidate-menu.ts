'use server'

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

export async function revalidateMenuPaths() {
  const cookieStore = cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options })
          } catch {
            // Cookie updates are not always writable in this context.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options })
          } catch {
            // Cookie updates are not always writable in this context.
          }
        },
      },
    }
  )

  const { data: isOwner, error } = await supabase.rpc('is_owner')

  if (error || !isOwner) {
    throw new Error('Non autorisé')
  }

  revalidatePath('/')
  revalidatePath('/menu')
}
