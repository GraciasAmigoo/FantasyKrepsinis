import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import { api } from '../api'

const schema = z.object({
  vardas: z.string().min(1, 'Įveskite vardą'),
  pavarde: z.string().min(1, 'Įveskite pavardę'),
  elPastas: z.string().email('Neteisingas el. paštas'),
  telNr: z.string(),
  prisijungimoVardas: z.string().min(3, 'Bent 3 simboliai'),
  slaptazodis: z.string().min(6, 'Bent 6 simboliai'),
})
type Laukai = z.infer<typeof schema>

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
      // Toliau – paskyros autentifikavimas el. pašto kodu
      navigate('/autentifikavimas')
    } catch {
      setKlaida('Toks prisijungimo vardas arba el. paštas jau naudojamas')
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit(pateikti)} sx={{ maxWidth: 400 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Registracija
      </Typography>
      {klaida && <Alert severity="error">{klaida}</Alert>}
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
      <Button type="submit" variant="contained" sx={{ mt: 2 }}>
        Registruotis
      </Button>
    </Box>
  )
}
