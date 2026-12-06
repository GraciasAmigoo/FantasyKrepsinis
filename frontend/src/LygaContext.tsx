import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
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
}

const Kontekstas = createContext<LygaKontekstas | null>(null)

export function LygaProvider({ children }: { children: ReactNode }) {
  const { vartotojas } = useAuth()
  const [manoLygos, setManoLygos] = useState<Lyga[]>([])
  const [pasirinktaLyga, setPasirinktaLyga] = useState<number | ''>('')

  const galiMatytiLygas =
    vartotojas?.role === 'IS_NAUDOTOJAS' ||
    vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  useEffect(() => {
    if (!vartotojas || !galiMatytiLygas) {
      setManoLygos([])
      setPasirinktaLyga('')
      return
    }

    api.get('/lygos/mano')
      .then(res => {
        const lygos: Lyga[] = res.data
        setManoLygos(lygos)
        setPasirinktaLyga(lygos.length > 0 ? lygos[0].id : '')
      })
      .catch(error => {
        console.error('Nepavyko gauti vartotojo lygų:', error)
        setManoLygos([])
        setPasirinktaLyga('')
      })
  }, [vartotojas, galiMatytiLygas])

  return (
    <Kontekstas.Provider value={{ manoLygos, pasirinktaLyga, setPasirinktaLyga }}>
      {children}
    </Kontekstas.Provider>
  )
}

export function useLyga() {
  const ctx = useContext(Kontekstas)
  if (!ctx) throw new Error('useLyga turi būti naudojamas LygaProvider viduje')
  return ctx
}