import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import { useLyga } from '../LygaContext'

type VieshaLyga = {
  id: number
  pavadinimas: string
  komanduSkaicius: number
  maksimalusKomanduSkaicius: number
  saukimoBusena: string
  arDalyvauju: boolean
}

// Gali būti įvestas tik kodas arba visa kvietimo nuoroda (…/lygos/prisijungti?kodas=ABC12345)
function istraukitiKoda(ivestis: string) {
  const t = ivestis.trim()
  const m = t.match(/[?&]kodas=([^&#\s]+)/i)
  return (m ? decodeURIComponent(m[1]) : t).toUpperCase()
}

// PA „Prisijungti prie lygos“: kvietimo kodas / nuoroda arba vieša lyga
export default function PrisijungimoPrieLygosLangas() {
  const { vartotojas } = useAuth()
  const { perkrautiLygas } = useLyga()
  const navigate = useNavigate()
  const [parametrai] = useSearchParams()
  const [kodas, setKodas] = useState(parametrai.get('kodas') ?? '')
  const [klaida, setKlaida] = useState('')
  const [siunciama, setSiunciama] = useState(false)
  const [vieshos, setVieshos] = useState<VieshaLyga[]>([])
  const bandyta = useRef(false)

  // Sėkmė: atnaujinam lygų sąrašą viršutinėje juostoje ir atidarom lygos pagrindinį langą
  async function sekme(lygosId: number) {
    await perkrautiLygas(lygosId)
    navigate(`/lygos/${lygosId}`)
  }

  async function prisijungtiKodu(reiksme: string) {
    const k = istraukitiKoda(reiksme)
    if (!k) {
      setKlaida('Įveskite kvietimo kodą arba nuorodą')
      return
    }
    setSiunciama(true)
    setKlaida('')
    try {
      const res = await api.post('/lygos/prisijungti', { kvietimoKodas: k })
      await sekme(res.data)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
      setSiunciama(false)
    }
  }

  async function prisijungtiPrieViesos(id: number) {
    setSiunciama(true)
    setKlaida('')
    try {
      const res = await api.post(`/lygos/${id}/prisijungti`)
      await sekme(res.data)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
      setSiunciama(false)
    }
  }

  // Atidarius kvietimo nuorodą (?kodas=...) bandoma prisijungti iškart
  useEffect(() => {
    const is = parametrai.get('kodas')
    if (vartotojas && is && !bandyta.current) {
      bandyta.current = true
      prisijungtiKodu(is)
    }
  }, [vartotojas])

  useEffect(() => {
    if (!vartotojas) return
    api
      .get('/lygos/vieshos')
      .then((res) => setVieshos(res.data))
      .catch(() => {})
  }, [vartotojas])

  if (!vartotojas) {
    return (
      <Alert severity="info">
        Norėdami prisijungti prie lygos, pirmiausia <Link to="/prisijungimas">prisijunkite</Link>.
      </Alert>
    )
  }

  return (
    <Box sx={{ maxWidth: 800 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Prisijungimas prie lygos
      </Typography>

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6">Turiu kvietimą</Typography>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault()
            prisijungtiKodu(kodas)
          }}
          sx={{ display: 'flex', gap: 1, mt: 1 }}
        >
          <TextField
            size="small"
            fullWidth
            label="Kvietimo kodas arba nuoroda"
            value={kodas}
            onChange={(e) => setKodas(e.target.value)}
          />
          <Button type="submit" variant="contained" disabled={siunciama}>
            Prisijungti
          </Button>
        </Box>
      </Paper>

      <Typography variant="h6">Viešos lygos</Typography>
      <Paper variant="outlined" sx={{ mt: 1 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Lyga</TableCell>
              <TableCell>Komandos</TableCell>
              <TableCell>Šaukimas</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {vieshos.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>Viešų lygų nėra</TableCell>
              </TableRow>
            )}
            {vieshos.map((l) => {
              const pilna = l.komanduSkaicius >= l.maksimalusKomanduSkaicius
              const prasidejo = l.saukimoBusena !== 'NEPRASIDEJES'
              return (
                <TableRow key={l.id}>
                  <TableCell>{l.pavadinimas}</TableCell>
                  <TableCell>
                    {l.komanduSkaicius} / {l.maksimalusKomanduSkaicius}
                  </TableCell>
                  <TableCell>{tekstas(l.saukimoBusena)}</TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="contained"
                      disabled={siunciama || l.arDalyvauju || pilna || prasidejo}
                      onClick={() => prisijungtiPrieViesos(l.id)}
                    >
                      {l.arDalyvauju ? 'Jau dalyvaujate' : pilna ? 'Pilna' : prasidejo ? 'Šaukimas prasidėjo' : 'Prisijungti'}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  )
}