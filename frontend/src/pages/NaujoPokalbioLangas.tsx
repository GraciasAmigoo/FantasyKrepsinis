
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
import { PuslapioAntraste } from '../components/Isdestymas'
import { api, klaidosTekstas } from '../api'

type Vartotojas = {
  id: number
  vardas: string
  pavarde: string
  prisijungimoVardas: string
}

export default function NaujoPokalbioLangas() {
  const navigate = useNavigate()

  const [vartotojai, setVartotojai] = useState<Vartotojas[]>([])
  const [gavejai, setGavejai] = useState<Vartotojas[]>([])
  const [zinute, setZinute] = useState('')
  const [rodytiGavejus, setRodytiGavejus] = useState(true)

  const [kraunasi, setKraunasi] = useState(true)
  const [siunciama, setSiunciama] = useState(false)
  const [klaida, setKlaida] = useState('')

  // Gauname visus galimus pokalbio dalyvius
  useEffect(() => {
    api
      .get('/pokalbiai/vartotojai')
      .then((res) => setVartotojai(res.data))
      .catch((e) => setKlaida(klaidosTekstas(e)))
      .finally(() => setKraunasi(false))
  }, [])

  // Pasirenkame arba panaikiname gavėją
  function keistiGaveja(vartotojas: Vartotojas) {
    setGavejai((dabartiniai) => {
      const jauPasirinktas = dabartiniai.some(
        (v) => v.id === vartotojas.id
      )

      if (jauPasirinktas) {
        return dabartiniai.filter((v) => v.id !== vartotojas.id)
      }

      return [...dabartiniai, vartotojas]
    })
  }

  // Siunčiame žinutę ir sukuriame pokalbį
  async function siusti() {
    if (gavejai.length === 0) {
      setKlaida('Pasirinkite bent vieną gavėją')
      return
    }

    if (!zinute.trim()) {
      setKlaida('Įveskite žinutės tekstą')
      return
    }

    setSiunciama(true)
    setKlaida('')

    try {
      const res = await api.post('/pokalbiai', {
        gavejuId: gavejai.map((v) => v.id),
        turinys: zinute.trim(),
      })

      navigate(`/pokalbiai/${res.data.id}`)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    } finally {
      setSiunciama(false)
    }
  }

  if (kraunasi) {
    return <CircularProgress />
  }

  return (
    <Box sx={{ maxWidth: 650, mx: 'auto' }}>
      <PuslapioAntraste
        kelias={
          <>
            <Link to="/pokalbiai">Pokalbiai</Link>&nbsp; / &nbsp;Naujas
          </>
        }
        pavadinimas="Naujas pokalbis"
        aprasas="Pasirinkite gavėjus ir parašykite pirmą žinutę"
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      {rodytiGavejus ? (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Pasirinkite pokalbio gavėjus
          </Typography>

          {vartotojai.length === 0 ? (
            <Typography>
              Kitų naudotojų nėra.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              {vartotojai.map((v) => (
                <FormControlLabel
                  key={v.id}
                  control={
                    <Checkbox
                      checked={gavejai.some((g) => g.id === v.id)}
                      onChange={() => keistiGaveja(v)}
                    />
                  }
                  label={`${v.vardas} ${v.pavarde} (${v.prisijungimoVardas})`}
                />
              ))}
            </Box>
          )}

          <Typography sx={{ mt: 2, mb: 2 }}>
            Pasirinkta gavėjų: {gavejai.length}
          </Typography>

          <Button
            variant="contained"
            disabled={gavejai.length === 0}
            onClick={() => {
              setKlaida('')
              setRodytiGavejus(false)
            }}
          >
            Tęsti
          </Button>

          <Button
            sx={{ ml: 1 }}
            onClick={() => navigate('/pokalbiai')}
          >
            Atšaukti
          </Button>
        </Paper>
      ) : (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Žinutės gavėjai
          </Typography>

          {gavejai.map((v) => (
            <Typography key={v.id} variant="body2">
              {v.vardas} {v.pavarde}
            </Typography>
          ))}

          <Button
            sx={{ mt: 1, mb: 2 }}
            onClick={() => {
              setKlaida('')
              setRodytiGavejus(true)
            }}
          >
            + Pridėti daugiau gavėjų
          </Button>

          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Žinutės tekstas"
            placeholder="Rašykite žinutę..."
            value={zinute}
            onChange={(e) => setZinute(e.target.value)}
            inputProps={{ maxLength: 255 }}
          />

          <Typography
            variant="caption"
            color="text.secondary"
          >
            {zinute.length}/255 simbolių
          </Typography>

          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              onClick={siusti}
              disabled={siunciama || !zinute.trim()}
            >
              {siunciama ? 'Siunčiama...' : 'Siųsti'}
            </Button>

            <Button
              onClick={() => navigate('/pokalbiai')}
              disabled={siunciama}
            >
              Atšaukti
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  )
}
