'use client'

import { supabase } from '@/lib/supabase'
import { useCallback, useEffect, useState, ReactNode } from 'react'
import { formatDakarDateTime, formatFCFA, generateWhatsAppLink } from '@/lib/utils'
import {
  Truck,
  Utensils,
  ShoppingCart,
  Clock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Eye,
  X,
  Phone,
  MapPin,
} from 'lucide-react'
import { RESTAURANT_NAME } from '@/lib/restaurant-config'

const ORDERS_PER_PAGE = 25

type DeliveryMode = 'takeaway' | 'on_site' | 'delivery'
type OrderStatus = 'new' | 'confirmed' | 'done'

interface OrderItem {
  id: string
  name: string
  qty: number
  price: number
}

interface AdminOrder {
  id: string
  customer_name: string
  customer_phone: string
  delivery_mode: DeliveryMode
  delivery_address: string | null
  delivery_fee: number
  items: OrderItem[]
  subtotal: number
  total: number
  status: OrderStatus
  created_at: string
}

const modeConfig: Record<DeliveryMode, { label: string; icon: ReactNode; color: string }> = {
  takeaway: { label: 'À emporter', icon: <ShoppingCart className="w-4 h-4" />, color: 'bg-blue-100 text-blue-700' },
  on_site: { label: 'Sur place', icon: <Utensils className="w-4 h-4" />, color: 'bg-green-100 text-green-700' },
  delivery: { label: 'Livraison', icon: <Truck className="w-4 h-4" />, color: 'bg-orange-100 text-orange-700' },
}

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  new: { label: 'Nouvelle', className: 'bg-yellow-100 text-yellow-700' },
  confirmed: { label: 'Confirmée', className: 'bg-blue-100 text-blue-700' },
  done: { label: 'Terminée', className: 'bg-green-100 text-green-700' },
}

function buildAdminOrderMessage(order: AdminOrder): string {
  const modeLabel = modeConfig[order.delivery_mode]?.label ?? order.delivery_mode
  const statusLabel = order.status === 'confirmed'
    ? 'Confirmée et en préparation'
    : order.status === 'done'
      ? 'Terminée'
      : 'Nouvelle'

  const lines = [
    `*Commande ${statusLabel} - ${RESTAURANT_NAME}*`,
    '',
    `Client: ${order.customer_name}`,
    `Tél: ${order.customer_phone}`,
    `Mode: ${modeLabel}`,
  ]

  if (order.delivery_address) {
    lines.push(`Adresse: ${order.delivery_address}`)
  }

  lines.push('', 'Plats:')
  for (const item of order.items ?? []) {
    lines.push(`- ${item.name} x${item.qty} (${formatFCFA(item.price * item.qty)})`)
  }
  lines.push('', `Sous-total: ${formatFCFA(order.subtotal)}`)

  if (order.delivery_fee > 0) {
    lines.push(`Frais de livraison: ${formatFCFA(order.delivery_fee)}`)
  }

  lines.push(`Total: ${formatFCFA(order.total)}`)
  return lines.join('\n')
}

export default function AdminCommandes() {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalOrders, setTotalOrders] = useState(0)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [modeFilter, setModeFilter] = useState<DeliveryMode | 'all'>('all')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setCurrentPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelectedOrder(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const loadOrders = useCallback(async (page: number) => {
    setLoading(true)
    const firstItem = (page - 1) * ORDERS_PER_PAGE

    try {
      let query = supabase
        .from('orders')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(firstItem, firstItem + ORDERS_PER_PAGE - 1)

      if (statusFilter !== 'all') query = query.eq('status', statusFilter)
      if (modeFilter !== 'all') query = query.eq('delivery_mode', modeFilter)

      const cleanedSearch = search.trim()
      if (cleanedSearch) {
        const escaped = cleanedSearch.replace(/[%,()\\]/g, ' ')
        query = query.or(
          `customer_name.ilike.%${escaped}%,customer_phone.ilike.%${escaped}%,delivery_address.ilike.%${escaped}%`
        )
      }

      const { data, count, error } = await query
      if (error) throw error
      setOrders((data ?? []) as AdminOrder[])
      setTotalOrders(count ?? 0)
      setErrorMessage('')
    } catch (error) {
      console.error('Unable to load orders:', error)
      setOrders([])
      setTotalOrders(0)
      setErrorMessage('Impossible de charger les commandes. Vérifiez votre connexion et les accès Supabase.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, modeFilter, search])

  useEffect(() => {
    loadOrders(currentPage)
  }, [currentPage, loadOrders])

  async function updateStatus(id: string, status: OrderStatus) {
    setUpdatingId(id)
    try {
      const { error } = await supabase.from('orders').update({ status }).eq('id', id)
      if (error) throw error
      setSelectedOrder((current) => current?.id === id ? { ...current, status } : current)
      await loadOrders(currentPage)
    } catch (error) {
      console.error('Unable to update order status:', error)
      setErrorMessage('Impossible de mettre à jour le statut de la commande.')
    } finally {
      setUpdatingId(null)
    }
  }

  function openWhatsApp(order: AdminOrder) {
    const message = buildAdminOrderMessage(order)
    const link = generateWhatsAppLink(order.customer_phone.replace(/[^\d]/g, ''), message)
    window.open(link, '_blank', 'noopener,noreferrer')
  }

  const hasFilters = statusFilter !== 'all' || modeFilter !== 'all' || searchInput.trim() !== ''

  function resetFilters() {
    setStatusFilter('all')
    setModeFilter('all')
    setSearchInput('')
    setSearch('')
    setCurrentPage(1)
  }

  if (loading && orders.length === 0) {
    return <div className="p-6">Chargement des commandes...</div>
  }

  const pageCount = Math.max(1, Math.ceil(totalOrders / ORDERS_PER_PAGE))
  const firstVisibleOrder = totalOrders === 0 ? 0 : (currentPage - 1) * ORDERS_PER_PAGE + 1
  const lastVisibleOrder = Math.min(currentPage * ORDERS_PER_PAGE, totalOrders)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Commandes</h1>
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="min-w-48 flex-1">
          <label htmlFor="orders-search" className="mb-1.5 block text-xs font-medium text-gray-600">
            Rechercher
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="orders-search"
              type="search"
              placeholder="Nom, téléphone, adresse..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </div>
        <div>
          <label htmlFor="orders-status" className="mb-1.5 block text-xs font-medium text-gray-600">
            Statut
          </label>
          <select
            id="orders-status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as OrderStatus | 'all')
              setCurrentPage(1)
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          >
            <option value="all">Tous</option>
            <option value="new">Nouvelles</option>
            <option value="confirmed">Confirmées</option>
            <option value="done">Terminées</option>
          </select>
        </div>
        <div>
          <label htmlFor="orders-mode" className="mb-1.5 block text-xs font-medium text-gray-600">
            Mode
          </label>
          <select
            id="orders-mode"
            value={modeFilter}
            onChange={(event) => {
              setModeFilter(event.target.value as DeliveryMode | 'all')
              setCurrentPage(1)
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          >
            <option value="all">Tous</option>
            <option value="takeaway">À emporter</option>
            <option value="on_site">Sur place</option>
            <option value="delivery">Livraison</option>
          </select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Réinitialiser
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="text-gray-600 border-b">
              <th className="px-4 pb-3 pt-4 font-medium">Date</th>
              <th className="px-4 pb-3 font-medium">Client</th>
              <th className="px-4 pb-3 font-medium">Téléphone</th>
              <th className="px-4 pb-3 font-medium">Mode</th>
              <th className="px-4 pb-3 font-medium">Plats</th>
              <th className="px-4 pb-3 font-medium text-right">Total</th>
              <th className="px-4 pb-3 font-medium text-center">Statut</th>
              <th className="px-4 pb-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const cfg = modeConfig[o.delivery_mode]
              const itemCount = (o.items ?? []).reduce((sum, item) => sum + item.qty, 0)
              return (
                <tr key={o.id} className="border-b last:border-b-0 hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                    {formatDakarDateTime(o.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium">{o.customer_name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{o.customer_phone}</td>
                  <td className="px-4 py-3">
                    <span
                      title={cfg.label}
                      aria-label={`Mode : ${cfg.label}`}
                      className={`inline-flex items-center justify-center rounded-full p-2 ${cfg.color}`}
                    >
                      {cfg.icon}
                      <span className="sr-only">{cfg.label}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {itemCount} article{itemCount > 1 ? 's' : ''}
                  </td>
                  <td className="px-4 py-3 font-medium text-right whitespace-nowrap">
                    {formatFCFA(o.total)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${statusConfig[o.status]?.className ?? statusConfig.new.className}`}>
                      {statusConfig[o.status]?.label ?? o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(o)}
                      title="Voir le détail de la commande"
                      aria-label={`Voir le détail de la commande de ${o.customer_name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {o.status === 'new' && (
                      <button
                        type="button"
                        disabled={updatingId === o.id}
                        onClick={() => updateStatus(o.id, 'confirmed')}
                        title="Confirmer la commande"
                        aria-label={`Confirmer la commande de ${o.customer_name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    {o.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={updatingId === o.id}
                        onClick={() => updateStatus(o.id, 'done')}
                        title="Marquer comme terminée"
                        aria-label={`Terminer la commande de ${o.customer_name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-green-600 hover:bg-green-50 hover:text-green-800 disabled:opacity-40"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openWhatsApp(o)}
                      title="Contacter le client sur WhatsApp"
                      aria-label={`Contacter ${o.customer_name} sur WhatsApp`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#25D366] hover:bg-green-50 hover:text-green-700"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-5 w-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {orders.length === 0 && !loading && !errorMessage && (
        <div className="rounded-xl bg-white py-20 text-center text-gray-500">
          <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>Aucune commande ne correspond à vos filtres.</p>
        </div>
      )}

      {totalOrders > 0 && (
        <nav
          aria-label="Pagination des commandes"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-gray-600">
            Commandes {firstVisibleOrder} à {lastVisibleOrder} sur {totalOrders}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1}
              title="Page précédente"
              aria-label="Page précédente"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-20 text-center text-sm text-gray-600">
              Page {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={currentPage >= pageCount}
              title="Page suivante"
              aria-label="Page suivante"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-5">
              <div>
                <h2 id="order-detail-title" className="text-xl font-bold text-gray-900">
                  Commande de {selectedOrder.customer_name}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {formatDakarDateTime(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Fermer le détail de la commande"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig[selectedOrder.status]?.className ?? statusConfig.new.className}`}>
                  {statusConfig[selectedOrder.status]?.label ?? selectedOrder.status}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${modeConfig[selectedOrder.delivery_mode]?.color}`}>
                  {modeConfig[selectedOrder.delivery_mode]?.icon}
                  {modeConfig[selectedOrder.delivery_mode]?.label}
                </span>
              </div>

              <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
                <a
                  href={`tel:+221${selectedOrder.customer_phone.replace(/[^\d]/g, '')}`}
                  className="flex items-center gap-2 font-medium text-gray-900 hover:text-orange-700"
                >
                  <Phone className="h-4 w-4 text-gray-500" />
                  {selectedOrder.customer_phone}
                </a>
                {selectedOrder.delivery_address && (
                  <p className="flex items-start gap-2 text-gray-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                    {selectedOrder.delivery_address}
                  </p>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-gray-900">Plats commandés</h3>
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                  {(selectedOrder.items ?? []).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <span className="text-gray-800">
                        <span className="font-semibold">{item.qty}×</span> {item.name}
                      </span>
                      <span className="font-medium whitespace-nowrap text-gray-900">
                        {formatFCFA(item.price * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Sous-total</span>
                  <span>{formatFCFA(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.delivery_fee > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Livraison</span>
                    <span>{formatFCFA(selectedOrder.delivery_fee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-950">
                  <span>Total</span>
                  <span className="text-orange-700">{formatFCFA(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-200 bg-white p-5">
              <button
                type="button"
                onClick={() => openWhatsApp(selectedOrder)}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white hover:bg-[#1ebe5d]"
              >
                WhatsApp client
              </button>
              {selectedOrder.status === 'new' && (
                <button
                  type="button"
                  disabled={updatingId === selectedOrder.id}
                  onClick={() => updateStatus(selectedOrder.id, 'confirmed')}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" /> Confirmer
                </button>
              )}
              {selectedOrder.status === 'confirmed' && (
                <button
                  type="button"
                  disabled={updatingId === selectedOrder.id}
                  onClick={() => updateStatus(selectedOrder.id, 'done')}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" /> Terminer
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
