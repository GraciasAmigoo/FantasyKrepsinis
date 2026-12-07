import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Divider } from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { useAuth } from '../AuthContext'

declare global {
  interface Window {
    google?: any
  }
}

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

// PA „Prisijungti per Google“: Google prisijungimo mygtukas.
// Gavus Google žetoną, siunčiam jį į backend – jis patikrina žetoną, prijungia esamą arba sukuria naują vartotoją.
export default function GoogleMygtukas() {
  const { atnaujinti } = useAuth()
  const navigate = useNavigate()
  const vieta = useRef<HTMLDivElement>(null)
  const [klientoId, setKlientoId] = useState('')
  const [klaida, setKlaida] = useState('')

  // Kliento ID imam iš backend; jei nenustatytas, mygtuko nerodom
  useEffect(() => {
    api
      .get('/auth/google/klientas')
      .then((res) => setKlientoId(res.data.clientId ?? ''))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!klientoId) return

    function paruosti() {
      if (!window.google || !vieta.current) return
      window.google.accounts.id.initialize({
        client_id: klientoId,
        callback: async (atsakymas: { credential: string }) => {
          try {
            await api.post('/auth/google', { credential: atsakymas.credential })
            await atnaujinti() // vartotojas jau prijungtas
            navigate('/')
          } catch (e) {
            setKlaida(klaidosTekstas(e))
          }
        },
      })
      window.google.accounts.id.renderButton(vieta.current, { theme: 'outline', size: 'large', locale: 'lt' })
    }

    if (window.google) {
      paruosti()
      return
    }
    let skriptas = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT}"]`)
    if (!skriptas) {
      skriptas = document.createElement('script')
      skriptas.src = GOOGLE_SCRIPT
      skriptas.async = true
      document.head.appendChild(skriptas)
    }
    skriptas.addEventListener('load', paruosti)
    return () => skriptas?.removeEventListener('load', paruosti)
  }, [klientoId, atnaujinti, navigate])

  if (!klientoId) return null

  return (
    <Box sx={{ mt: 3 }}>
      <Divider sx={{ mb: 2, color: 'text.disabled', fontSize: 13 }}>arba</Divider>
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <div ref={vieta} />
      </Box>
    </Box>
  )
}