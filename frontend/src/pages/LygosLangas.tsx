import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'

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
      <Button
        variant="outlined"
        sx={{ mb: 2 }}
        onClick={() => navigate(-1)}
      >
        Grįžti atgal
      </Button>

      <Typography variant="h5">{lyga.pavadinimas}</Typography>

      <Typography sx={{ mt: 1 }}>
        Tipas: {tekstas(lyga.tipas)} · Komandų: {lyga.komandos.length} /{' '}
        {lyga.maksimalusKomanduSkaicius} · Keitimų langas:{' '}
        {tekstas(lyga.keitimuBusena)} · Šaukimas:{' '}
        {tekstas(lyga.saukimoBusena)} · Sukurta: {lyga.sukurimoData}
      </Typography>

      {kvietimoKodas && (
        <Typography sx={{ mt: 1 }}>
          Kvietimo kodas: <b>{kvietimoKodas}</b> · Kvietimo nuoroda:{' '}
          {`${window.location.origin}/lygos/prisijungti?kodas=${kvietimoKodas}`}
        </Typography>
      )}

      <Button
        variant="contained"
        component={Link}
        to={`/lygos/${lyga.id}/saukimas`}
        sx={{ mt: 2, mr: 2 }}
      >
        Šaukimo langas
      </Button>

      {galiRedaguoti && (
        <Button
          variant="outlined"
          component={Link}
          to={`/lygos/${lyga.id}/redagavimas`}
          sx={{ mt: 2 }}
        >
          Redaguoti lygą
        </Button>
      )}

      <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>
        Komandos
      </Typography>

      <Table size="small">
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
        <Typography sx={{ mt: 2 }}>
          Lygoje dar nėra komandų.
        </Typography>
      )}
    </>
  )
}