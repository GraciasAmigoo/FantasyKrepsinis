import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Paper, Typography } from '@mui/material'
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
    <Paper sx={{ maxWidth: 460, mx: 'auto', mt: 4, p: 4 }}>
      <Typography variant="overline" color="text.disabled">
        1 žingsnis iš 2
      </Typography>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Paskyros patvirtinimas
      </Typography>
      {pranesimas && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {pranesimas}
        </Alert>
      )}
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Jūsų paskyra dar nepatvirtinta. Patvirtinimo kodas bus išsiųstas jūsų el. pašto adresu.
      </Typography>
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida} <Link to="/prisijungimas">Prisijungti</Link>
        </Alert>
      )}
      <Button variant="contained" size="large" fullWidth onClick={siustiKoda}>
        Siųsti patvirtinimo kodą
      </Button>
    </Paper>
  )
}
