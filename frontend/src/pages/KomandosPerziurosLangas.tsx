
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  CircularProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField
} from '@mui/material'
import { api, tekstas } from '../api'
import { PozicijosZyme, PuslapioAntraste, Rodikliai, Rodiklis, Skydelis, skaicius } from '../components/Isdestymas'

type Zaidejas = {
  id: number
  vardas: string
  pavarde: string
  pozicija: string | null
  virtualiuTaskaiPerTura: number | null
  virtualiuTaskuVidurkis: number | null
  marskineliuNumeris: number | null
  kapitonas: boolean | null
  busena: string | null
  sveikatosBukle: string | null
}

type Komanda = {
  id: number
  pavadinimas: string
  virtualiuTaskuSuma: number | null
  vieta: number | null
  lygosPavadinimas: string | null
  zaidejai: Zaidejas[]
}

export default function KomandosPerziurosLangas() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [komanda, setKomanda] = useState<Komanda | null>(null)
  const [kraunasi, setKraunasi] = useState(true)
  const [klaida, setKlaida] = useState('')
  const [rusiuotiPagal, setRusiuotiPagal] = useState('pozicija')

  useEffect(() => {
    async function gautiKomanda() {
      try {
        setKraunasi(true)
        setKlaida('')

        const atsakymas = await api.get(`/komandos/${id}`)
        setKomanda(atsakymas.data)
      } catch {
        setKlaida('Nepavyko gauti komandos informacijos.')
      } finally {
        setKraunasi(false)
      }
    }

    gautiKomanda()
  }, [id])

  const surikiuotiZaidejai = useMemo(() => {
    if (!komanda) return []

    const kopija = [...komanda.zaidejai]

    if (rusiuotiPagal === 'taskai') {
      kopija.sort(
        (a, b) =>
          (b.virtualiuTaskuVidurkis ?? 0) -
          (a.virtualiuTaskuVidurkis ?? 0)
      )
    } else {
      kopija.sort((a, b) =>
        (a.pozicija ?? '').localeCompare(
          b.pozicija ?? '',
          'lt'
        )
      )
    }

    return kopija
  }, [komanda, rusiuotiPagal])

  if (kraunasi) return <CircularProgress />

  if (klaida) {
    return <Alert severity="error">{klaida}</Alert>
  }

  if (!komanda) {
    return <Alert severity="info">Komanda nerasta.</Alert>
  }

  return (
    <Box>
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
        pavadinimas={komanda.pavadinimas}
        aprasas={`Lyga: ${komanda.lygosPavadinimas ?? 'Nenurodyta'}`}
        desine={
          <Rodikliai>
            <Rodiklis pavadinimas="Komandos taškai" reiksme={komanda.virtualiuTaskuSuma ?? 0} />
            <Rodiklis pavadinimas="Vieta lygoje" reiksme={komanda.vieta ?? '—'} />
            <Rodiklis pavadinimas="Žaidėjai" reiksme={komanda.zaidejai.length} />
          </Rodikliai>
        }
      />

      {surikiuotiZaidejai.length === 0 ? (
        <Alert severity="info">
          Komandoje žaidėjų nėra.
        </Alert>
      ) : (
        <Skydelis
          pavadinimas="Komandos žaidėjai"
          meta={
            <TextField
              select
              size="small"
              value={rusiuotiPagal}
              onChange={e => setRusiuotiPagal(e.target.value)}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="pozicija">Pagal poziciją</MenuItem>
              <MenuItem value="taskai">Pagal taškus</MenuItem>
            </TextField>
          }
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Poz.</TableCell>
                <TableCell>Žaidėjas</TableCell>
                <TableCell>Nr.</TableCell>
                <TableCell>Būsena</TableCell>
                <TableCell>Sveikata</TableCell>
                <TableCell align="right">Per turą</TableCell>
                <TableCell align="right">Vidurkis</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {surikiuotiZaidejai.map(zaidejas => (
                <TableRow key={zaidejas.id} hover>
                  <TableCell>
                    {zaidejas.pozicija ? <PozicijosZyme pozicija={zaidejas.pozicija} /> : '—'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>
                    {zaidejas.vardas} {zaidejas.pavarde}
                    {zaidejas.kapitonas ? ' (K)' : ''}
                  </TableCell>
                  <TableCell>{zaidejas.marskineliuNumeris ?? '—'}</TableCell>
                  <TableCell>{tekstas(zaidejas.busena)}</TableCell>
                  <TableCell>{tekstas(zaidejas.sveikatosBukle)}</TableCell>
                  <TableCell align="right">{skaicius(zaidejas.virtualiuTaskaiPerTura)}</TableCell>
                  <TableCell align="right">{skaicius(zaidejas.virtualiuTaskuVidurkis)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Skydelis>
      )}
    </Box>
  )
}
