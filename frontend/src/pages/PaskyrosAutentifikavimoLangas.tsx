import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Box, Button, Typography } from '@mui/material'
import { api, klaidosTekstas } from '../api'

// PA „Autentifikuoti paskyrą“, 1 langas: po registracijos (arba nepatvirtintam vartotojui jungiantis)
// paprašoma išsiųsti kodą
export default function PaskyrosAutentifikavimoLangas() {
  const navigate = useNavigate()
  // Pranešimas po sėkmingos registracijos (perduodamas iš registracijos formos)
  const pranesimas = (useLocation().state as { pranesimas?: string } | null)?.pranesimas
  const [klaida, setKlaida] = useState('')

  async function siustiKoda() {
    try {
      await api.post('/auth/siusti-koda')
      navigate('/kodas')
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  return (
    <Box sx={{ maxWidth: 400 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Paskyros patvirtinimas
      </Typography>
      {pranesimas && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {pranesimas}
        </Alert>
      )}
      <Typography sx={{ mb: 2 }}>
        Jūsų paskyra dar nepatvirtinta. Patvirtinimo kodas bus išsiųstas jūsų el. pašto adresu.
      </Typography>
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida} <Link to="/prisijungimas">Prisijungti</Link>
        </Alert>
      )}
      <Button variant="contained" onClick={siustiKoda}>
        Siųsti patvirtinimo kodą
      </Button>
    </Box>
  )
}
