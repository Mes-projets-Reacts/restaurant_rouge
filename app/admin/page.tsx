'use client'

import { supabase } from '@/lib/supabase'
import { useCallback, useEffect, useState } from 'react'
import { formatFCFA } from '@/lib/utils'
import {
  DollarSign,
  ShoppingCart,
  Truck,
  Utensils,
  Clock,
} from 'lucide-react'

type DeliveryMode = 'on_site' | 'takeaway' | 'delivery'

interface AdminStats {
  total_orders: number
  today_orders: number
  today_revenue: number
  all_time_revenue: number
  available_dishes: number
  mode_counts: Record<DeliveryMode, number>
}

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color: string
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  return (
    <div className={`bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4`}>
      <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center text-white`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const loadStats = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.rpc('get_admin_stats')
      if (error) throw error
      if (!data) throw new Error('La base de données n’a pas retourné de statistiques.')
      setStats(data as AdminStats)
      setErrorMessage('')
    } catch (error) {
      console.error('Unable to load admin stats:', error)
      const details = error instanceof Error ? error.message : String(error)
      if (/get_admin_stats.*not found|Could not find the function/i.test(details)) {
        setErrorMessage('La fonction de statistiques n’est pas installée. Exécutez la migration supabase/migrations/20261230_admin_stats.sql dans Supabase.')
      } else {
        setErrorMessage('Impossible de charger les statistiques. Vérifiez votre connexion et les accès Supabase.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  if (loading && !stats) {
    return <div className="h-64 flex items-center justify-center">Chargement...</div>
  }

  if (!stats) {
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={loadStats}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Réessayer
        </button>
      </div>
    )
  }

  const modeCounts = stats.mode_counts
  const modeTotal = Object.values(modeCounts).reduce((sum, count) => sum + count, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Commandes totales"
          value={stats.total_orders}
          icon={<ShoppingCart className="w-5 h-5" />}
          color="bg-blue-500"
        />
        <StatCard
          title="Commandes aujourd'hui"
          value={stats.today_orders}
          icon={<Clock className="w-5 h-5" />}
          color="bg-orange-500"
        />
        <StatCard
          title="CA aujourd'hui"
          value={formatFCFA(stats.today_revenue)}
          icon={<DollarSign className="w-5 h-5" />}
          color="bg-green-500"
        />
        <StatCard
          title="CA cumulé"
          value={formatFCFA(stats.all_time_revenue)}
          icon={<DollarSign className="w-5 h-5" />}
          color="bg-emerald-700"
        />
        <StatCard
          title="Plats disponibles"
          value={stats.available_dishes}
          icon={<Utensils className="w-5 h-5" />}
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="mb-4">
            <h3 className="font-semibold text-gray-900">Répartition des modes</h3>
            <p className="mt-1 text-xs text-gray-500">Sur l’ensemble des commandes enregistrées</p>
          </div>
          {modeTotal === 0 ? (
            <p className="py-3 text-sm text-gray-500">Aucune commande enregistrée pour le moment.</p>
          ) : (
            <div className="space-y-4">
              {[
                { key: 'on_site' as const, label: 'Sur place', icon: <Utensils className="w-4 h-4 text-gray-600" /> },
                { key: 'takeaway' as const, label: 'À emporter', icon: <ShoppingCart className="w-4 h-4 text-gray-600" /> },
                { key: 'delivery' as const, label: 'Livraison', icon: <Truck className="w-4 h-4 text-gray-600" /> },
              ].map((item) => {
                const count = modeCounts[item.key]
                const percentage = Math.round((count / modeTotal) * 100)

                return (
                  <div key={item.key}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        {item.icon}
                        <span className="text-gray-600">{item.label}</span>
                      </div>
                      <span className="font-medium text-gray-900">
                        {count} <span className="font-normal text-gray-500">({percentage} %)</span>
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${item.label} : ${percentage} % des commandes`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percentage}
                      className="h-2 overflow-hidden rounded-full bg-gray-100"
                    >
                      <div
                        className="h-full rounded-full bg-orange-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
