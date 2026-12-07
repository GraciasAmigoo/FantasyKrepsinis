import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Alert, Box, Button, Checkbox, List, ListItemButton, ListItemText,
  Paper, Step, StepLabel, Stepper, Table, TableBody, TableCell,
  TableHead, TableRow, Typography
} from '@mui/material'
import { api } from '../api'
import { PuslapioAntraste } from '../components/Isdestymas'

type Komanda = { id: number; pavadinimas: string; savininkas?: string }
type Zaidejas = {
  id: number
  vardas: string
  pavarde: string
  pozicija: string
  realiKomanda: string
  taskuVidurkis: number | null
}

const zingsniai = ['Komanda', 'Norimi krepšininkai', 'Siūlomi krepšininkai', 'Suvestinė']

function ZaidejuLentele({
  zaidejai, pasirinkti, perjungti
}: {
  zaidejai: Zaidejas[]
  pasirinkti: number[]
  perjungti: (id: number) => void
}) {
  return (
    <Paper>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell padding="checkbox" />
            <TableCell>Krepšininkas</TableCell>
            <TableCell>Pozicija</TableCell>
            <TableCell>Komanda</TableCell>
            <TableCell align="right">Taškų vidurkis</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {zaidejai.map(z => (
            <TableRow key={z.id} hover onClick={() => perjungti(z.id)} sx={{ cursor: 'pointer' }}>
              <TableCell padding="checkbox">
                <Checkbox checked={pasirinkti.includes(z.id)} />
              </TableCell>
              <TableCell>{z.vardas} {z.pavarde}</TableCell>
              <TableCell>{z.pozicija?.replace(/_/g, ' ')}</TableCell>
              <TableCell>{z.realiKomanda}</TableCell>
              <TableCell align="right">{z.taskuVidurkis ?? '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  )
}

export default function MainuPasiulymoForma() {
  const { id: lygosId } = useParams()
  const navigate = useNavigate()

  const [zingsnis, setZingsnis] = useState(0)
  const [klaida, setKlaida] = useState('')
  const [siunciama, setSiunciama] = useState(false)

  const [komandos, setKomandos] = useState<Komanda[]>([])
  const [manoKomanda, setManoKomanda] = useState<Komanda | null>(null)
  const [pasirinktaKomanda, setPasirinktaKomanda] = useState<Komanda | null>(null)

  const [kitoZaidejai, setKitoZaidejai] = useState<Zaidejas[]>([])
  const [manoZaidejai, setManoZaidejai] = useState<Zaidejas[]>([])
  const [norimi, setNorimi] = useState<number[]>([])
  const [siulomi, setSiulomi] = useState<number[]>([])

  const grizti = `/lygos/${lygosId}/mainai`

  useEffect(() => {
    Promise.all([
      api.get(`/mainai/lyga/${lygosId}/komandos`),
      api.get(`/mainai/lyga/${lygosId}/mano-komanda`)
    ])
      .then(([k, m]) => {
        setKomandos(k.data)
        setManoKomanda(m.data)
        return api.get(`/mainai/komanda/${m.data.id}/zaidejai`)
      })
      .then(res => setManoZaidejai(res.data))
      .catch(() => setKlaida('Nepavyko užkrauti duomenų. Ar turite komandą šioje lygoje?'))
  }, [lygosId])

  function pasirinktiKomanda(k: Komanda) {
    setPasirinktaKomanda(k)
    setNorimi([])
    setKlaida('')
    api.get(`/mainai/komanda/${k.id}/zaidejai`)
      .then(res => { setKitoZaidejai(res.data); setZingsnis(1) })
      .catch(() => setKlaida('Nepavyko gauti komandos krepšininkų.'))
  }

  const perjungti = (sarasas: number[], set: (x: number[]) => void) => (id: number) =>
    set(sarasas.includes(id) ? sarasas.filter(x => x !== id) : [...sarasas, id])

  async function patvirtinti() {
    if (!pasirinktaKomanda) return
    setSiunciama(true)
    try {
      await api.post('/mainai', {
        lygaId: Number(lygosId),
        komandaId: pasirinktaKomanda.id,
        norimiZaidejai: norimi,
        siulomiZaidejai: siulomi
      })
      navigate(grizti)
    } catch (e: any) {
      setKlaida(e?.response?.data?.message ?? 'Nepavyko pateikti mainų pasiūlymo.')
      setSiunciama(false)
    }
  }

  const pavadinimai = (zaidejai: Zaidejas[], ids: number[]) =>
    zaidejai.filter(z => ids.includes(z.id))

  return (
    <>
      <PuslapioAntraste
        kelias={
          <>
            <Link to={grizti}>Mainai</Link>&nbsp; / &nbsp;Naujas pasiūlymas
          </>
        }
        pavadinimas="Pasiūlyti mainus"
        aprasas="Pasirinkite komandą, norimus gauti ir siūlomus krepšininkus"
      />

      <Paper sx={{ px: 3, py: 2.5, mb: 3 }}>
        <Stepper activeStep={zingsnis}>
          {zingsniai.map(s => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}
        </Stepper>
      </Paper>

      {klaida && <Alert severity="error" sx={{ mb: 2 }}>{klaida}</Alert>}

      {zingsnis === 0 && (
        <>
          <Typography sx={{ mb: 1 }}>Pasirinkite komandą, kuriai siūlysite mainus</Typography>
          {komandos.length === 0 && !klaida && (
            <Typography color="text.secondary">Šioje lygoje kitų komandų nėra.</Typography>
          )}
          <Paper>
            <List>
              {komandos.map(k => (
                <ListItemButton key={k.id} divider onClick={() => pasirinktiKomanda(k)}>
                  <ListItemText primary={k.pavadinimas} secondary={k.savininkas} />
                </ListItemButton>
              ))}
            </List>
          </Paper>
          <Box sx={{ mt: 2 }}>
            <Button onClick={() => navigate(grizti)}>Atšaukti</Button>
          </Box>
        </>
      )}

      {zingsnis === 1 && pasirinktaKomanda && (
        <>
          <Typography sx={{ mb: 1 }}>
            Pasirinkite norimus gauti krepšininkus iš {pasirinktaKomanda.pavadinimas} komandos
          </Typography>
          <ZaidejuLentele
            zaidejai={kitoZaidejai}
            pasirinkti={norimi}
            perjungti={perjungti(norimi, setNorimi)}
          />
          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
            <Button onClick={() => setZingsnis(0)}>Atgal</Button>
            <Button variant="contained" disabled={norimi.length === 0} onClick={() => setZingsnis(2)}>
              Tęsti
            </Button>
          </Box>
        </>
      )}

      {zingsnis === 2 && (
        <>
          <Typography sx={{ mb: 1 }}>Pasirinkite siūlomus krepšininkus iš savo komandos</Typography>
          <ZaidejuLentele
            zaidejai={manoZaidejai}
            pasirinkti={siulomi}
            perjungti={perjungti(siulomi, setSiulomi)}
          />
          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
            <Button onClick={() => setZingsnis(1)}>Atgal</Button>
            <Button variant="contained" disabled={siulomi.length === 0} onClick={() => setZingsnis(3)}>
              Tęsti
            </Button>
          </Box>
        </>
      )}

      {zingsnis === 3 && pasirinktaKomanda && (
        <>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Mainų suvestinė</Typography>
            <Typography sx={{ mt: 1 }}>
              <b>Gaunate</b> iš {pasirinktaKomanda.pavadinimas}:
            </Typography>
            {pavadinimai(kitoZaidejai, norimi).map(z => (
              <Typography key={z.id}>• {z.vardas} {z.pavarde}</Typography>
            ))}
            <Typography sx={{ mt: 2 }}>
              <b>Atiduodate</b> iš {manoKomanda?.pavadinimas}:
            </Typography>
            {pavadinimai(manoZaidejai, siulomi).map(z => (
              <Typography key={z.id}>• {z.vardas} {z.pavarde}</Typography>
            ))}
          </Paper>
          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
            <Button onClick={() => setZingsnis(2)}>Atgal</Button>
            <Button variant="contained" disabled={siunciama} onClick={patvirtinti}>
              Patvirtinti
            </Button>
            <Button color="error" onClick={() => navigate(grizti)}>
              Atšaukti mainus
            </Button>
          </Box>
        </>
      )}
    </>
  )
}