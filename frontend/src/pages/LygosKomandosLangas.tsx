
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Typography,
  Button
} from '@mui/material'
import { api } from '../api'
import { useAuth } from '../AuthContext'

type Komanda = {
  id: number
  pavadinimas: string
  virtualiuTaskuSuma: number | null
  vieta: number | null
  zaidejuSkaicius: number
  savininkas: string | null
}

type Lyga = {
  id: number
  pavadinimas: string
  komandos: Komanda[]
}

export default function LygosKomandosLangas() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { vartotojas } = useAuth()

  const [lyga, setLyga] = useState<Lyga | null>(null)
  const [kraunasi, setKraunasi] = useState(true)
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    async function gautiLyga() {
      try {
        setKraunasi(true)
        setKlaida('')

        const atsakymas = await api.get(`/lygos/${id}`)
        setLyga(atsakymas.data)
      } catch {
        setKlaida('Nepavyko gauti lygos komandų.')
      } finally {
        setKraunasi(false)
      }
    }

    gautiLyga()
  }, [id])

  if (kraunasi) return <CircularProgress />
  if (klaida) return <Alert severity="error">{klaida}</Alert>
  if (!lyga) return <Alert severity="info">Lyga nerasta.</Alert>

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        {lyga.pavadinimas} – komandos
      </Typography>

      {lyga.komandos.length === 0 ? (
        <Alert severity="info">
          Šioje lygoje komandų nėra.
        </Alert>
      ) : (
        lyga.komandos.map(komanda => (
          <Card
            key={komanda.id}
            sx={{
              mb: 2,
              cursor: 'pointer',
              '&:hover': { boxShadow: 5 }
            }}
            onClick={() => navigate(`/komandos/${komanda.id}`)}
          >
            <CardContent>
              <Typography variant="h6">
                {komanda.pavadinimas}
              </Typography>

              <Typography>
                Taškai: {komanda.virtualiuTaskuSuma ?? 0}
              </Typography>

              <Typography>
                Vieta: {komanda.vieta ?? 'Nenurodyta'}
              </Typography>

              <Typography>
                Žaidėjų skaičius: {komanda.zaidejuSkaicius}
              </Typography>

              <Button sx={{ mt: 1 }}>
                Peržiūrėti komandą
              </Button>

              {/* Dovydas R.: savo komandos sudėtį (pridėti / pašalinti žaidėjus) redaguoja tik savininkas */}
              {komanda.savininkas === vartotojas?.prisijungimoVardas && (
                <Button
                  variant="contained"
                  sx={{ mt: 1, ml: 1 }}
                  onClick={e => {
                    e.stopPropagation()
                    navigate(`/komandos/${komanda.id}/redagavimas`)
                  }}
                >
                  Redaguoti sudėtį
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  )
}
