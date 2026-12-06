import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import type { Naudotojas } from './NaudotojuSarasoLangas'
import { PuslapioAntraste, Rodikliai, Rodiklis, Skydelis } from '../components/Isdestymas'

// PA „Priskirti roles“ (administratorius)
export default function RoliuPriskyrimoForma() {
  const { id } = useParams()
  const [naudotojas, setNaudotojas] = useState<Naudotojas | null>(null)
  const [lygos, setLygos] = useState<{ id: number; pavadinimas: string }[]>([])
  const [role, setRole] = useState('')
  const [lygaId, setLygaId] = useState('')
  const [klaida, setKlaida] = useState('')
  const [sekme, setSekme] = useState('')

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
      // 13: pranešimas „Rolė sėkmingai priskirta“; atnaujinama rodoma dabartinė rolė
      const res = await api.get(`/admin/naudotojai/${id}`)
      setNaudotojas(res.data)
      setKlaida('')
      setSekme('Rolė sėkmingai priskirta')
    } catch (e) {
      setSekme('')
      setKlaida(klaidosTekstas(e))
    }
  }

  if (!naudotojas) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  return (
    <>
      <PuslapioAntraste
        kelias={
          <>
            <Link to="/naudotojai">Naudotojai</Link>&nbsp; / &nbsp;Rolės priskyrimas
          </>
        }
        pavadinimas={`${naudotojas.vardas} ${naudotojas.pavarde}`}
        aprasas={`${naudotojas.prisijungimoVardas} · ${naudotojas.elPastas}`}
        desine={
          <Rodikliai>
            <Rodiklis pavadinimas="Dabartinė rolė" reiksme={tekstas(naudotojas.role)} tekstinis />
            {naudotojas.lyga && <Rodiklis pavadinimas="Administruojama lyga" reiksme={naudotojas.lyga} tekstinis />}
          </Rodikliai>
        }
      />
      <Skydelis pavadinimas="Nauja rolė" sx={{ maxWidth: 560 }}>
        <Box sx={{ px: 2.5, pb: 3 }}>
          {klaida && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {klaida}
            </Alert>
          )}
          {sekme && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {sekme}
            </Alert>
          )}

          <FormLabel>Pasirinkite rolę</FormLabel>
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
          <Button color="inherit" sx={{ mt: 2 }} component={Link} to="/naudotojai">
            {sekme ? 'Grįžti į sąrašą' : 'Atšaukti'}
          </Button>
        </Box>
      </Skydelis>
    </>
  )
}
