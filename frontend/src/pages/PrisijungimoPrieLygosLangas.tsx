import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import { useLyga } from '../LygaContext'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'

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
    <Box sx={{ maxWidth: 860 }}>
      <PuslapioAntraste
        pavadinimas="Prisijungimas prie lygos"
        aprasas="Įveskite gautą kvietimo kodą arba prisijunkite prie viešos lygos"
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      <Skydelis pavadinimas="Turiu kvietimą" meta="Privačios lygos" sx={{ mb: 3 }}>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault()
            prisijungtiKodu(kodas)
          }}
          sx={{ display: 'flex', gap: 1, px: 2.5, pb: 2.5 }}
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
      </Skydelis>

      <Skydelis pavadinimas="Viešos lygos" meta="Prisijungti galima be kvietimo">
        <Table>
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
                <TableCell colSpan={4} sx={{ color: 'text.disabled' }}>
                  Viešų lygų nėra
                </TableCell>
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
      </Skydelis>
    </Box>
  )
}