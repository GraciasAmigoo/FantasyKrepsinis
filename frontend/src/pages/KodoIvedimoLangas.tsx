import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { useAuth } from '../AuthContext'

const schema = z.object({
  kodas: z.string().regex(/^\d{6}$/, 'Kodą sudaro 6 skaitmenys'),
})
type Laukai = z.infer<typeof schema>

// PA „Autentifikuoti paskyrą“, 2 langas: įvedamas iš el. laiško gautas kodas
export default function KodoIvedimoLangas() {
  const { atnaujinti } = useAuth()
  const navigate = useNavigate()
  const [klaida, setKlaida] = useState('')
  const [pranesimas, setPranesimas] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Laukai>({ resolver: zodResolver(schema) })

  async function patvirtinti(d: Laukai) {
    try {
      await api.post('/auth/patvirtinti-koda', { kodas: d.kodas })
      await atnaujinti() // vartotojas jau prijungtas
      navigate('/')
    } catch (e) {
      setPranesimas('')
      setKlaida(klaidosTekstas(e))
    }
  }

  async function siustiIsNaujo() {
    try {
      await api.post('/auth/siusti-koda')
      setKlaida('')
      setPranesimas('Naujas kodas išsiųstas')
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit(patvirtinti)} sx={{ maxWidth: 400 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Įveskite patvirtinimo kodą
      </Typography>
      {klaida && <Alert severity="error">{klaida}</Alert>}
      {pranesimas && <Alert severity="success">{pranesimas}</Alert>}
      <TextField
        label="Kodas"
        fullWidth
        margin="normal"
        {...register('kodas')}
        error={!!errors.kodas}
        helperText={errors.kodas?.message}
      />
      <Button type="submit" variant="contained" sx={{ mt: 2, mr: 1 }}>
        Patvirtinti
      </Button>
      <Button sx={{ mt: 2 }} onClick={siustiIsNaujo}>
        Siųsti kodą iš naujo
      </Button>
    </Box>
  )
}
