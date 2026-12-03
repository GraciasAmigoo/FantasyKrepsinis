import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  FormLabel,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import type { Naudotojas } from './NaudotojuSarasoLangas'

// PA „Priskirti roles“ (administratorius)
export default function RoliuPriskyrimoForma() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [naudotojas, setNaudotojas] = useState<Naudotojas | null>(null)
  const [lygos, setLygos] = useState<{ id: number; pavadinimas: string }[]>([])
  const [role, setRole] = useState('')
  const [lygaId, setLygaId] = useState('')
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    api
      .get(`/admin/naudotojai/${id}`)
      .then((res) => {
        setNaudotojas(res.data)
        setRole(res.data.role)
        setLygaId(res.data.lygaId?.toString() ?? '')
      })
      .catch((e) => setKlaida(klaidosTekstas(e)))
    api.get('/lygos').then((res) => setLygos(res.data))
  }, [id])

  async function priskirti() {
    try {
      await api.post(`/admin/naudotojai/${id}/role`, { role, lygaId: lygaId ? Number(lygaId) : null })
      navigate('/naudotojai')
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  if (!naudotojas) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  return (
    <Box sx={{ maxWidth: 450 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Rolės priskyrimas
      </Typography>
      <Typography>
        Naudotojas: {naudotojas.vardas} {naudotojas.pavarde} ({naudotojas.prisijungimoVardas})
      </Typography>
      <Typography sx={{ mb: 2 }}>
        Dabartinė rolė: {tekstas(naudotojas.role)}
        {naudotojas.lyga && ` (${naudotojas.lyga})`}
      </Typography>
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      <FormLabel>Nauja rolė</FormLabel>
      <RadioGroup value={role} onChange={(e) => setRole(e.target.value)}>
        <FormControlLabel value="IS_NAUDOTOJAS" control={<Radio />} label="IS naudotojas" />
        <FormControlLabel value="LYGOS_ADMINISTRATORIUS" control={<Radio />} label="Lygos administratorius" />
        <FormControlLabel value="ADMINISTRATORIUS" control={<Radio />} label="Administratorius" />
      </RadioGroup>

      {role === 'LYGOS_ADMINISTRATORIUS' && (
        <TextField
          select
          label="Administruojama lyga"
          fullWidth
          margin="normal"
          value={lygaId}
          onChange={(e) => setLygaId(e.target.value)}
        >
          {lygos.map((l) => (
            <MenuItem key={l.id} value={l.id.toString()}>
              {l.pavadinimas}
            </MenuItem>
          ))}
        </TextField>
      )}

      <Button variant="contained" onClick={priskirti} sx={{ mt: 2, mr: 1 }}>
        Priskirti rolę
      </Button>
      <Button sx={{ mt: 2 }} component={Link} to="/naudotojai">
        Atšaukti
      </Button>
    </Box>
  )
}
