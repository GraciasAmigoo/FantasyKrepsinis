
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { PuslapioAntraste } from '../components/Isdestymas'
import { spalvos } from '../theme'

type Zinute = {
  id: number
  turinys: string
  issiuntimoData: string
  siuntejoId: number
  siuntejoVardas: string
  siuntejoPavarde: string
}

export default function PokalbioLangas() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [zinutes, setZinutes] = useState<Zinute[]>([])
  const [naujaZinute, setNaujaZinute] = useState('')
  const [manoId, setManoId] = useState<number | null>(null)

  const [kraunasi, setKraunasi] = useState(true)
  const [siunciama, setSiunciama] = useState(false)
  const [klaida, setKlaida] = useState('')

  const gautiZinutes = useCallback(async () => {
    try {
      const res = await api.get(`/pokalbiai/${id}/zinutes`)
      setZinutes(res.data)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    } finally {
      setKraunasi(false)
    }
  }, [id])

  useEffect(() => {
    api.get('/auth/as')
      .then((res) => setManoId(res.data.id))
      .catch((e) => setKlaida(klaidosTekstas(e)))

    gautiZinutes()
  }, [gautiZinutes])

  async function siustiZinute() {
    if (!naujaZinute.trim()) {
      return
    }

    setSiunciama(true)
    setKlaida('')

    try {
      await api.post(`/pokalbiai/${id}/zinutes`, {
        turinys: naujaZinute.trim(),
      })

      setNaujaZinute('')
      await gautiZinutes()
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
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 3 }}>
      <PuslapioAntraste
        kelias={
          <Box
            component="span"
            onClick={() => navigate('/pokalbiai')}
            sx={{ cursor: 'pointer', '&:hover': { color: 'text.secondary' } }}
          >
            ← Grįžti į pokalbius
          </Box>
        }
        pavadinimas="Pokalbis"
        aprasas={`${zinutes.length} žinutės`}
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      <Paper
        sx={{
          p: 2,
          minHeight: 350,
          maxHeight: 500,
          overflowY: 'auto',
          mb: 2,
        }}
      >
            {zinutes.length === 0 && !klaida ? (
            <Typography color="text.secondary">
                Šiame pokalbyje žinučių nėra.
            </Typography>
            ) : (
            zinutes.map((z) => {
                const mano = z.siuntejoId === manoId

                return (
                <Box
                    key={z.id}
                    sx={{
                    display: 'flex',
                    justifyContent: mano ? 'flex-end' : 'flex-start',
                    mb: 2,
                    }}
                >
                    <Box
                    sx={{
                        maxWidth: '75%',
                        bgcolor: mano ? spalvos.akcentasSviesus : spalvos.linija2,
                        color: 'text.primary',
                        borderRadius: 2,
                        p: 1.5,
                    }}
                    >
                    <Typography variant="caption" fontWeight="bold">
                        {mano
                        ? 'Jūs'
                        : `${z.siuntejoVardas} ${z.siuntejoPavarde}`}
                    </Typography>

                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                        {z.turinys}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                        {z.issiuntimoData}
                    </Typography>
                    </Box>
                </Box>
                )
            })
            )}
      </Paper>

      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <TextField
          fullWidth
          multiline
          minRows={2}
          maxRows={5}
          label="Rašyti žinutę"
          value={naujaZinute}
          onChange={(e) => setNaujaZinute(e.target.value)}
          inputProps={{ maxLength: 255 }}
        />

        <Button
          variant="contained"
          onClick={siustiZinute}
          disabled={siunciama || !naujaZinute.trim()}
        >
          {siunciama ? 'Siunčiama' : 'Siųsti'}
        </Button>
      </Box>
    </Box>
  )
}
