import { useState } from 'react'
import axios from 'axios'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Button, Paper, TextField, Typography } from '@mui/material'
import { useAuth } from '../AuthContext'
import GoogleMygtukas from './GoogleMygtukas'

// Formos laukai ir jų taisyklės
const schema = z.object({
  prisijungimoVardas: z.string().min(1, 'Įveskite prisijungimo vardą'),
  slaptazodis: z.string().min(1, 'Įveskite slaptažodį'),
})
type Laukai = z.infer<typeof schema>

export default function PrisijungimoForma() {
  const { prisijungti } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Pranešimas po sėkmingos registracijos (perduodamas iš registracijos formos)
  const pranesimas = (location.state as { pranesimas?: string } | null)?.pranesimas
  const [klaida, setKlaida] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Laukai>({ resolver: zodResolver(schema) })

  async function pateikti(d: Laukai) {
    try {
      await prisijungti(d.prisijungimoVardas, d.slaptazodis)
      navigate('/')
    } catch (e) {
      // PA „Autentifikuoti paskyrą“: paskyra dar nepatvirtinta -> patvirtinimas el. pašto kodu
      if (axios.isAxiosError(e) && e.response?.status === 403) {
        navigate('/autentifikavimas')
        return
      }
      setKlaida('Neteisingas prisijungimo vardas arba slaptažodis')
    }
  }

  return (
    <Paper component="form" onSubmit={handleSubmit(pateikti)} sx={{ maxWidth: 440, mx: 'auto', mt: 4, p: 4 }}>
      <Typography variant="overline" color="text.disabled">
        Fantasy krepšinis
      </Typography>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Prisijungimas
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 1 }}>
        Prisijunkite prie savo paskyros
      </Typography>
      {pranesimas && <Alert severity="success">{pranesimas}</Alert>}
      {klaida && <Alert severity="error">{klaida}</Alert>}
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
        Prisijungti
      </Button>
      <GoogleMygtukas />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
        Neturite paskyros? <Link to="/registracija">Registruokitės</Link>
      </Typography>
    </Paper>
  )
}