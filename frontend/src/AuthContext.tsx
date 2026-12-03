import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { api, Vartotojas } from './api'

// Čia laikomas prisijungęs naudotojas, kad jį matytų visi langai: const { vartotojas } = useAuth()
type Auth = {
  vartotojas: Vartotojas | null
  prisijungti: (prisijungimoVardas: string, slaptazodis: string) => Promise<void>
  atsijungti: () => Promise<void>
  atnaujinti: () => Promise<void>
}

const AuthContext = createContext<Auth>(null!)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [vartotojas, setVartotojas] = useState<Vartotojas | null>(null)
  const [kraunasi, setKraunasi] = useState(true)

  // Paklausiam backend, kas prisijungęs (atidarius puslapį ir patvirtinus paskyros kodą)
  async function atnaujinti() {
    try {
      const res = await api.get('/auth/as')
      setVartotojas(res.data)
    } catch {
      setVartotojas(null)
    }
  }

  useEffect(() => {
    atnaujinti().finally(() => setKraunasi(false))
  }, [])

  async function prisijungti(prisijungimoVardas: string, slaptazodis: string) {
    const res = await api.post('/auth/prisijungimas', { prisijungimoVardas, slaptazodis })
    setVartotojas(res.data)
  }

  async function atsijungti() {
    await api.post('/auth/atsijungimas')
    setVartotojas(null)
  }

  if (kraunasi) return null

  return (
    <AuthContext.Provider value={{ vartotojas, prisijungti, atsijungti, atnaujinti }}>{children}</AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
