'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Utensils, Mail, Lock } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [blockedUntil, setBlockedUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const router = useRouter()

  useEffect(() => {
    if (!blockedUntil) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [blockedUntil])

  const remainingSeconds = Math.max(0, Math.ceil((blockedUntil - now) / 1000))

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (remainingSeconds > 0) return
    setError('')
    setLoading(true)

    const { error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setLoading(false)

    if (err) {
      const attempts = failedAttempts + 1
      setFailedAttempts(attempts)
      if (attempts >= 3) {
        setBlockedUntil(Date.now() + 30000)
        setNow(Date.now())
        setError('Trop de tentatives échouées. Réessayez dans 30 secondes.')
      } else {
        setError('Email ou mot de passe incorrect.')
      }
      return
    }

    setFailedAttempts(0)
    setBlockedUntil(0)
    router.push('/admin')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-orange-600 flex items-center justify-center mx-auto mb-4">
            <Utensils className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Connexion propriétaire</h2>
          <p className="text-gray-500">Espace de gestion</p>
        </div>

        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-100">
              {error}
            </div>
          )}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  required
                  className="w-full pl-10 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  className="w-full pl-10 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" className="w-full py-3" disabled={loading || remainingSeconds > 0}>
              {loading
                ? 'Connexion...'
                : remainingSeconds > 0
                  ? `Réessayez dans ${remainingSeconds} s`
                  : 'Se connecter'}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-gray-500">
            L’accès propriétaire est configuré depuis Supabase.
          </p>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400">
          Dakar, Sénégal
        </div>
      </div>
    </div>
  )
}