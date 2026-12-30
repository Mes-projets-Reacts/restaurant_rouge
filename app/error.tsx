'use client'

import { useEffect } from 'react'
import { Utensils } from 'lucide-react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-700">
        <Utensils className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-gray-950">Un imprévu est survenu</h1>
      <p className="mt-2 text-gray-600">
        Impossible d’afficher le menu pour le moment. Vérifiez votre connexion puis réessayez.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white transition hover:bg-orange-700"
      >
        Réessayer
      </button>
    </div>
  )
}
