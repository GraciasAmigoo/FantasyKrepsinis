
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  MenuItem,
  Select,
  Typography
} from '@mui/material'
import { api, tekstas } from '../api'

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
      <Button
        variant="outlined"
        sx={{ mb: 2 }}
        onClick={() => navigate(-1)}
      >
        Grįžti atgal
      </Button>

      <Typography variant="h4" sx={{ mb: 1 }}>
        {komanda.pavadinimas}
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Lyga: {komanda.lygosPavadinimas ?? 'Nenurodyta'}
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography>
            **Komandos taškai:** {komanda.virtualiuTaskuSuma ?? 0}
          </Typography>

          <Typography>
            **Vieta lygoje:** {komanda.vieta ?? 'Nenurodyta'}
          </Typography>

          <Typography>
            **Žaidėjų skaičius:** {komanda.zaidejai.length}
          </Typography>
        </CardContent>
      </Card>

      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
        <Typography variant="h5">
          Komandos žaidėjai
        </Typography>

        <FormControl size="small" sx={{ minWidth: 170 }}>
          <Select
            value={rusiuotiPagal}
            onChange={e => setRusiuotiPagal(e.target.value)}
          >
            <MenuItem value="pozicija">Pagal poziciją</MenuItem>
            <MenuItem value="taskai">Pagal taškus</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {surikiuotiZaidejai.length === 0 ? (
        <Alert severity="info">
          Komandoje žaidėjų nėra.
        </Alert>
      ) : (
        surikiuotiZaidejai.map(zaidejas => (
          <Card key={zaidejas.id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">
                {zaidejas.vardas} {zaidejas.pavarde}
                {zaidejas.kapitonas ? ' (Kapitonas)' : ''}
              </Typography>

              <Typography>
                Pozicija: {tekstas(zaidejas.pozicija)}
              </Typography>

              <Typography>
                Marškinėlių numeris:{' '}
                {zaidejas.marskineliuNumeris ?? '—'}
              </Typography>

              <Typography>
                Taškai per turą:{' '}
                {zaidejas.virtualiuTaskaiPerTura ?? 0}
              </Typography>

              <Typography>
                Taškų vidurkis:{' '}
                {zaidejas.virtualiuTaskuVidurkis ?? 0}
              </Typography>

              <Typography>
                Būsena komandoje: {tekstas(zaidejas.busena)}
              </Typography>

              <Typography>
                Sveikatos būklė: {tekstas(zaidejas.sveikatosBukle)}
              </Typography>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  )
}
