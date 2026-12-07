import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material'
import { api, klaidosTekstas } from '../api'

const schema = z.object({
  vardas: z.string().trim().min(1, 'Įveskite vardą'),
  pavarde: z.string().trim().min(1, 'Įveskite pavardę'),
  elPastas: z.string().trim().email('Neteisingas el. paštas'),
  telNr: z.string(),
  prisijungimoVardas: z.string().trim().min(3, 'Bent 3 simboliai'),
  slaptazodis: z.string().min(8, 'Bent 8 simboliai'),
})
type Laukai = z.infer<typeof schema>

// PA „Registruotis“: 1-3 užpildoma ir pateikiama forma, 6 pranešimas apie sėkmę, 7 nukreipimas į prisijungimo langą
export default function RegistracijosForma() {
  const navigate = useNavigate()
  const [klaida, setKlaida] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Laukai>({ resolver: zodResolver(schema) })

  async function pateikti(d: Laukai) {
    try {
      await api.post('/auth/registracija', d)
      // Registracija sėkminga – pagal navigavimo planą toliau paskyros autentifikavimo langas (el. pašto kodas)
      navigate('/autentifikavimas', {
        state: { pranesimas: 'Registracija sėkminga. Patvirtinkite paskyrą el. pašto kodu.' },
      })
    } catch (e) {
      // Klaidos pranešimas: neteisingi duomenys arba toks el. paštas jau panaudotas
      setKlaida(klaidosTekstas(e))
    }
  }

  return (
    <Paper component="form" onSubmit={handleSubmit(pateikti)} sx={{ maxWidth: 520, mx: 'auto', mt: 4, p: 4 }}>
      <Typography variant="overline" color="text.disabled">
        Fantasy krepšinis
      </Typography>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Registracija
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 1 }}>
        Sukurkite paskyrą – po registracijos ją patvirtinsite el. pašto kodu
      </Typography>
      {klaida && <Alert severity="error">{klaida}</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2 }}>
        <TextField
          label="Vardas"
          fullWidth
          margin="normal"
          {...register('vardas')}
          error={!!errors.vardas}
          helperText={errors.vardas?.message}
        />
        <TextField
          label="Pavardė"
          fullWidth
          margin="normal"
          {...register('pavarde')}
          error={!!errors.pavarde}
          helperText={errors.pavarde?.message}
        />
      </Box>
      <TextField
        label="El. paštas"
        fullWidth
        margin="normal"
        {...register('elPastas')}
        error={!!errors.elPastas}
        helperText={errors.elPastas?.message}
      />
      <TextField label="Tel. nr. (nebūtina)" fullWidth margin="normal" {...register('telNr')} />
      <TextField
        label="Prisijungimo vardas"
        fullWidth
        margin="normal"
        {...register('prisijungimoVardas')}
        error={!!errors.prisijungimoVardas}
        helperText={errors.prisijungimoVardas?.message}
      />
      <TextField
        label="Slaptažodis"
        type="password"
        fullWidth
        margin="normal"
        {...register('slaptazodis')}
        error={!!errors.slaptazodis}
        helperText={errors.slaptazodis?.message}
      />
      <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 2 }}>
        Registruotis
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
        Jau turite paskyrą? <Link to="/prisijungimas">Prisijunkite</Link>
      </Typography>
    </Paper>
  )
}