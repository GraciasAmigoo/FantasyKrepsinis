import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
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
  Typography
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import { PuslapioAntraste, Rodikliai, Rodiklis, Skydelis } from '../components/Isdestymas'
import { antrastesSriftas } from '../theme'

type Lyga = {
  id: number
  pavadinimas: string
  tipas: string
  maksimalusKomanduSkaicius: number
  keitimuBusena: string
  saukimoBusena: string
  sukurimoData: string
  komandos: {
    id: number
    pavadinimas: string
    virtualiuTaskuSuma: number | null
    vieta: number | null
    zaidejuSkaicius: number
  }[]
}

export default function LygosLangas() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { vartotojas } = useAuth()

  const [lyga, setLyga] = useState<Lyga | null>(null)
  const [klaida, setKlaida] = useState('')
  const [kraunasi, setKraunasi] = useState(true)
  const [kvietimoKodas, setKvietimoKodas] = useState<string | null>(null)

  useEffect(() => {
    async function gautiLyga() {
      try {
        setKraunasi(true)
        setKlaida('')

        const res = await api.get(`/lygos/${id}`)
        setLyga(res.data)
      } catch (e) {
        setKlaida(klaidosTekstas(e))
      } finally {
        setKraunasi(false)
      }
    }

    gautiLyga()
  }, [id])

  // Kvietimo kodą mato tik administratorius / tos lygos administratorius (kitiems backend grąžina 403)
  useEffect(() => {
    setKvietimoKodas(null)
    if (vartotojas?.role !== 'ADMINISTRATORIUS' && vartotojas?.role !== 'LYGOS_ADMINISTRATORIUS') return
    api
      .get(`/lygos/${id}/kvietimas`)
      .then((res) => setKvietimoKodas(res.data.kodas))
      .catch(() => {})
  }, [id, vartotojas?.role])

  if (kraunasi) return <Typography>Kraunama...</Typography>
  if (klaida) return <Alert severity="error">{klaida}</Alert>
  if (!lyga) return <Alert severity="info">Lyga nerasta.</Alert>

  const galiRedaguoti =
    vartotojas?.role === 'ADMINISTRATORIUS' ||
    vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  return (
    <>
      <PuslapioAntraste
        kelias={
          <Box
            component="span"
            onClick={() => navigate(-1)}
            sx={{ cursor: 'pointer', '&:hover': { color: 'text.secondary' } }}
          >
            ← Grįžti atgal
          </Box>
        }
        pavadinimas={lyga.pavadinimas}
        aprasas={`${tekstas(lyga.tipas)} lyga · sukurta ${lyga.sukurimoData}`}
        desine={
          <Rodikliai>
            <Rodiklis pavadinimas="Komandos" reiksme={lyga.komandos.length} is={lyga.maksimalusKomanduSkaicius} />
            <Rodiklis
              pavadinimas="Keitimų langas"
              reiksme={tekstas(lyga.keitimuBusena)}
              taskas={lyga.keitimuBusena === 'ATIDARYTAS' ? 'zalias' : 'pilkas'}
            />
            <Rodiklis pavadinimas="Šaukimas" reiksme={tekstas(lyga.saukimoBusena)} tekstinis />
          </Rodikliai>
        }
      />

      {kvietimoKodas && (
        <Paper sx={{ p: 2, px: 2.5, mb: 2, display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="overline" component="div" color="text.disabled">
              Kvietimo kodas
            </Typography>
            <Box sx={{ fontFamily: antrastesSriftas, fontSize: 26, fontWeight: 600, letterSpacing: '0.08em', lineHeight: 1.1 }}>
              {kvietimoKodas}
            </Box>
          </Box>
          <Box sx={{ flex: 1, minWidth: 260 }}>
            <Typography variant="overline" component="div" color="text.disabled">
              Kvietimo nuoroda
            </Typography>
            <Typography sx={{ wordBreak: 'break-all' }}>
              {`${window.location.origin}/lygos/prisijungti?kodas=${kvietimoKodas}`}
            </Typography>
          </Box>
        </Paper>
      )}

      <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
        <Button variant="contained" component={Link} to={`/lygos/${lyga.id}/saukimas`}>
          Šaukimo langas
        </Button>

        {galiRedaguoti && (
          <Button variant="outlined" color="secondary" component={Link} to={`/lygos/${lyga.id}/redagavimas`}>
            Redaguoti lygą
          </Button>
        )}
      </Box>

      <Skydelis pavadinimas="Komandos" meta={`${lyga.komandos.length} iš ${lyga.maksimalusKomanduSkaicius}`}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Vieta</TableCell>
              <TableCell>Komanda</TableCell>
              <TableCell>Žaidėjų</TableCell>
              <TableCell>Taškai</TableCell>
              <TableCell>Peržiūra</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {lyga.komandos.map(k => (
              <TableRow
                key={k.id}
                hover
                sx={{ cursor: 'pointer' }}
                onClick={() => navigate(`/komandos/${k.id}`)}
              >
                <TableCell>{k.vieta ?? '—'}</TableCell>
                <TableCell>{k.pavadinimas}</TableCell>
                <TableCell>{k.zaidejuSkaicius}</TableCell>
                <TableCell>{k.virtualiuTaskuSuma ?? 0}</TableCell>
                <TableCell>
                  <Button
                    size="small"
                    onClick={e => {
                      e.stopPropagation()
                      navigate(`/komandos/${k.id}`)
                    }}
                  >
                    Peržiūrėti komandą
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {lyga.komandos.length === 0 && (
          <Typography color="text.disabled" sx={{ px: 2.5, py: 2 }}>
            Lygoje dar nėra komandų.
          </Typography>
        )}
      </Skydelis>
    </>
  )
}