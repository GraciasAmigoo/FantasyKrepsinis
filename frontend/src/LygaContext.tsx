import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { useAuth } from './AuthContext'

export type Lyga = {
  id: number
  pavadinimas: string
}

type LygaKontekstas = {
  manoLygos: Lyga[]
  pasirinktaLyga: number | ''
  setPasirinktaLyga: (id: number | '') => void
  // Iš naujo gauna naudotojo lygas (pvz. po prisijungimo prie lygos); pasirinkti – kurią lygą pažymėti
  perkrautiLygas: (pasirinkti?: number) => Promise<void>
}

const Kontekstas = createContext<LygaKontekstas | null>(null)

export function LygaProvider({ children }: { children: ReactNode }) {
  const { vartotojas } = useAuth()
  const [manoLygos, setManoLygos] = useState<Lyga[]>([])
  const [pasirinktaLyga, setPasirinktaLyga] = useState<number | ''>('')

  const galiMatytiLygas =
    vartotojas?.role === 'IS_NAUDOTOJAS' ||
    vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  const perkrautiLygas = useCallback(
    async (pasirinkti?: number) => {
      if (!vartotojas || !galiMatytiLygas) {
        setManoLygos([])
        setPasirinktaLyga('')
        return
      }
      try {
        const res = await api.get('/lygos/mano')
        const lygos: Lyga[] = res.data
        setManoLygos(lygos)
        if (pasirinkti !== undefined && lygos.some(l => l.id === pasirinkti)) {
          setPasirinktaLyga(pasirinkti)
        } else {
          setPasirinktaLyga(lygos.length > 0 ? lygos[0].id : '')
        }
      } catch (error) {
        console.error('Nepavyko gauti vartotojo lygų:', error)
        setManoLygos([])
        setPasirinktaLyga('')
      }
    },
    [vartotojas, galiMatytiLygas]
  )

  useEffect(() => {
    perkrautiLygas()
  }, [perkrautiLygas])

  return (
    <Kontekstas.Provider value={{ manoLygos, pasirinktaLyga, setPasirinktaLyga, perkrautiLygas }}>
      {children}
    </Kontekstas.Provider>
  )
}

export function useLyga() {
  const ctx = useContext(Kontekstas)
  if (!ctx) throw new Error('useLyga turi būti naudojamas LygaProvider viduje')
  return ctx
}