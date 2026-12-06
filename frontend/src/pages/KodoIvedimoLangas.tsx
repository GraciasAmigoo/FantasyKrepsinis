import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material'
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
    <Paper component="form" onSubmit={handleSubmit(patvirtinti)} sx={{ maxWidth: 460, mx: 'auto', mt: 4, p: 4 }}>
      <Typography variant="overline" color="text.disabled">
        2 žingsnis iš 2
      </Typography>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Įveskite patvirtinimo kodą
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        6 skaitmenų kodas išsiųstas jūsų el. paštu. Jis galioja 10 minučių.
      </Typography>
      {klaida && <Alert severity="error">{klaida}</Alert>}
      {pranesimas && <Alert severity="success">{pranesimas}</Alert>}
      <TextField
        label="Kodas"
        fullWidth
        margin="normal"
        inputProps={{ inputMode: 'numeric', maxLength: 6, style: { fontSize: 22, letterSpacing: '0.4em' } }}
        {...register('kodas')}
        error={!!errors.kodas}
        helperText={errors.kodas?.message}
      />
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <Button type="submit" variant="contained" size="large">
          Patvirtinti
        </Button>
        <Button color="inherit" onClick={siustiIsNaujo}>
          Siųsti kodą iš naujo
        </Button>
      </Box>
    </Paper>
  )
}
