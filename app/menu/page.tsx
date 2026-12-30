import { CalendarDays, Clock } from 'lucide-react'
import { OrderForm } from '@/components/order-form'
import { getTodayMenu } from '@/lib/get-today-menu'
import { DELIVERY_FEE } from '@/lib/restaurant-config'

export const revalidate = 120

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ''

export default async function MenuPage() {
  const { today, dishes } = await getTodayMenu()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-orange-700">
            <CalendarDays className="h-4 w-4" />
            {new Date(`${today}T12:00:00`).toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'Africa/Dakar',
            })}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-950">Menu du jour</h1>
          <p className="mt-2 text-gray-600">Choisissez vos plats, puis indiquez comment les recevoir.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-sm font-medium text-green-800">
          <Clock className="h-4 w-4" /> Préparé aujourd’hui
        </span>
      </div>

      <OrderForm
        dishes={dishes}
        whatsappNumber={WHATSAPP_NUMBER}
        deliveryFee={DELIVERY_FEE}
      />
    </div>
  )
}
