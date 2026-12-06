import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, Paper, Stack, Typography } from '@mui/material'
import { api } from '../api'

type Zaidejas = { vardas: string; pavarde: string }

type Mainai = {
  id: number
  busena: string
  siulymoData: string | null
  atsakymoData: string | null
  siulytojas: string
  gavejas: string
  perziureta: boolean
  siulomiZaidejai: Zaidejas[]
  norimiZaidejai: Zaidejas[]
}

type Atsakymas = { pasiulyti: Mainai[]; gauti: Mainai[] }

const vardai = (z: Zaidejas[]) => z.map(x => `${x.vardas} ${x.pavarde}`).join(', ')

function spalva(busena: string) {
  if (busena === 'Priimtas') return 'success'
  if (busena === 'Atmestas') return 'error'
  if (busena === 'Atsauktas') return 'default'
  return 'warning'
}

export default function MainuLangas() {
  const { id: lygosId } = useParams()
  const [duomenys, setDuomenys] = useState<Atsakymas>({ pasiulyti: [], gauti: [] })
  const [klaida, setKlaida] = useState('')
  // Pasiūlymai, kurie šį kartą buvo atidaryti pirmą kartą (žyma „Naujas“ lieka, kol esame lange)
  const [naujiIds, setNaujiIds] = useState<number[]>([])

  const uzkrauti = useCallback(() => {
    api.get(`/mainai/lyga/${lygosId}/mano`)
      .then(res => {
        const atsakymas: Atsakymas = res.data
        setDuomenys(atsakymas)
        setKlaida('')

        const nauji = atsakymas.gauti.filter(m => !m.perziureta).map(m => m.id)
        if (nauji.length > 0) {
          setNaujiIds(prev => Array.from(new Set([...prev, ...nauji])))
        }

        // Serveris pasiūlymus pažymėjo kaip peržiūrėtus – atnaujiname viršutinės juostos ženkliukus
        window.dispatchEvent(new Event('pranesimai'))
      })
      .catch(() => setKlaida('Nepavyko gauti mainų.'))
  }, [lygosId])

  useEffect(() => { uzkrauti() }, [uzkrauti])

  async function veiksmas(mainuId: number, kas: 'atsaukti' | 'priimti' | 'atmesti') {
    try {
      await api.post(`/mainai/${mainuId}/${kas}`)
      uzkrauti()
    } catch (e: any) {
      setKlaida(e?.response?.data?.message ?? 'Veiksmas nepavyko.')
    }
  }

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">Mainai</Typography>
        <Button variant="contained" component={Link} to={`/lygos/${lygosId}/mainai/nauji`}>
          Pasiūlyti mainus
        </Button>
      </Box>

      {klaida && <Alert severity="error" sx={{ mt: 2 }}>{klaida}</Alert>}

      <Typography variant="h6" sx={{ mt: 3 }}>Mano pasiūlyti mainai</Typography>
      {duomenys.pasiulyti.length === 0 && (
        <Typography color="text.secondary">Mainų pasiūlymų nepateikėte.</Typography>
      )}
      <Stack spacing={2} sx={{ mt: 1 }}>
        {duomenys.pasiulyti.map(m => (
          <Paper key={m.id} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography fontWeight="bold">Naudotojui: {m.gavejas}</Typography>
              <Chip label={m.busena} color={spalva(m.busena) as any} size="small" />
            </Box>
            <Typography>Siūlau: {vardai(m.siulomiZaidejai)}</Typography>
            <Typography>Noriu gauti: {vardai(m.norimiZaidejai)}</Typography>
            <Typography variant="caption" color="text.secondary">
              Pateikta: {m.siulymoData ?? '-'}
            </Typography>
            {m.busena === 'Pateiktas' && (
              <Box sx={{ mt: 1 }}>
                <Button color="error" onClick={() => veiksmas(m.id, 'atsaukti')}>
                  Atšaukti
                </Button>
              </Box>
            )}
          </Paper>
        ))}
      </Stack>

      <Typography variant="h6" sx={{ mt: 4 }}>Man pasiūlyti mainai</Typography>
      {duomenys.gauti.length === 0 && (
        <Typography color="text.secondary">Mainų pasiūlymų negavote.</Typography>
      )}
      <Stack spacing={2} sx={{ mt: 1 }}>
        {duomenys.gauti.map(m => (
          <Paper key={m.id} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography fontWeight="bold">Siūlo: {m.siulytojas}</Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {naujiIds.includes(m.id) && (
                  <Chip label="Naujas" color="error" size="small" />
                )}
                <Chip label={m.busena} color={spalva(m.busena) as any} size="small" />
              </Box>
            </Box>
            <Typography>Jums siūlo: {vardai(m.siulomiZaidejai)}</Typography>
            <Typography>Prašo iš jūsų: {vardai(m.norimiZaidejai)}</Typography>
            <Typography variant="caption" color="text.secondary">
              Pateikta: {m.siulymoData ?? '-'}
            </Typography>
            {m.busena === 'Pateiktas' && (
              <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                <Button variant="contained" onClick={() => veiksmas(m.id, 'priimti')}>
                  Priimti
                </Button>
                <Button color="error" onClick={() => veiksmas(m.id, 'atmesti')}>
                  Atmesti
                </Button>
              </Box>
            )}
          </Paper>
        ))}
      </Stack>
    </>
  )
}