import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl font-bold text-orange-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-gray-950">Page introuvable</h1>
      <p className="mt-2 text-gray-600">
        Cette page n’existe pas ou n’est plus disponible.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white transition hover:bg-orange-700"
      >
        Retour au menu
      </Link>
    </div>
  )
}
