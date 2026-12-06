import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'

type SudetiesZaidejas = {
  komandosZaidejasId: number
  zaidejasId: number
  vardas: string
  pozicija: string
  vidurkis: number | null
  kapitonas: boolean
  busena: string
}
type LaisvasAgentas = {
  zaidejasId: number
  vardas: string
  pozicija: string
  vidurkis: number | null
  realiKomanda: string
}
type Komanda = {
  id: number
  pavadinimas: string
  lygaId: number
  lyga: string
  keitimuLangas: string
  saukimoBusena: string
  laisvosVietos: number
  laisvosStartoVietos: number
  sudetis: SudetiesZaidejas[]
  laisviAgentai: LaisvasAgentas[]
}

const POZICIJOS = [
  'IZAIDEJAS',
  'ATAKUOJANTIS_GYNEJAS',
  'LENGVASIS_KRASTO_PUOLEJAS',
  'SUNKUSIS_KRASTO_PUOLEJAS',
  'VIDURIO_PUOLEJAS',
]

// PA „Pridėti žaidėją į komandą“ ir „Pašalinti žaidėją iš komandos“
export default function KomandosRedagavimoForma() {
  const { id } = useParams()
  const [komanda, setKomanda] = useState<Komanda | null>(null)
  const [paieska, setPaieska] = useState('') // laisvų agentų paieška pagal vardą
  const [pozicija, setPozicija] = useState('')
  const [vieta, setVieta] = useState('ATSARGINIS_ZAIDEJAS') // laisva vieta komandoje, į kurią pridedama
  const [klaida, setKlaida] = useState('')
  const [salinamas, setSalinamas] = useState<SudetiesZaidejas | null>(null) // Šalinimo patvirtinimo langui

  function ikelti() {
    api
      .get(`/komandos/${id}/sudetis`)
      .then((res) => {
        setKomanda(res.data)
        if (res.data.laisvosStartoVietos === 0) setVieta('ATSARGINIS_ZAIDEJAS')
      })
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }

  useEffect(ikelti, [id])

  async function prideti(zaidejasId: number) {
    try {
      await api.post(`/komandos/${id}/zaidejai`, { zaidejasId, vieta })
      setKlaida('')
      ikelti()
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  async function pasalinti() {
    if (!salinamas) return
    try {
      await api.delete(`/komandos/${id}/zaidejai/${salinamas.komandosZaidejasId}`)
      setKlaida('')
      ikelti()
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
    setSalinamas(null)
  }

  if (!komanda) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  // Laisvi agentai atrenkami pagal paieškos kriterijus: vardą ir poziciją
  const ieskomas = paieska.trim().toLowerCase()
  const laisvi = komanda.laisviAgentai.filter(
    (z) => (!pozicija || z.pozicija === pozicija) && (!ieskomas || z.vardas.toLowerCase().includes(ieskomas)),
  )
  const saukimasBaigtas = komanda.saukimoBusena === 'PASIBAIGES'

  return (
    <>
      <Typography variant="h5">Komandos redagavimas: {komanda.pavadinimas}</Typography>
      <Typography sx={{ mt: 1 }}>
        Lyga: <Link to={`/lygos/${komanda.lygaId}`}>{komanda.lyga}</Link> · Keitimų langas:{' '}
        {tekstas(komanda.keitimuLangas)} · Laisvos vietos komandoje: {komanda.laisvosVietos}
      </Typography>
      {klaida && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {klaida}
        </Alert>
      )}
      {!saukimasBaigtas && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Komandos sudėties keisti dar negalima: pirmiausia turi pasibaigti pradinis šaukimas.
        </Alert>
      )}

      <Typography variant="h6" sx={{ mt: 3 }}>
        Komandos sudėtis
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Poz.</TableCell>
            <TableCell>Žaidėjas</TableCell>
            <TableCell>Vid.</TableCell>
            <TableCell>Būsena</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {komanda.sudetis.map((z) => (
            <TableRow key={z.komandosZaidejasId}>
              <TableCell>{tekstas(z.pozicija)}</TableCell>
              <TableCell>
                <Link to={`/zaidejai/${z.zaidejasId}`}>{z.vardas}</Link> {z.kapitonas && '(K)'}
              </TableCell>
              <TableCell>{z.vidurkis ?? '—'}</TableCell>
              <TableCell>{tekstas(z.busena)}</TableCell>
              <TableCell>
                <Button size="small" color="error" disabled={!saukimasBaigtas} onClick={() => setSalinamas(z)}>
                  Pašalinti
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {komanda.sudetis.length === 0 && <Typography sx={{ mt: 1 }}>Komandoje žaidėjų nėra.</Typography>}

      <Typography variant="h6" sx={{ mt: 3 }}>
        Laisvi agentai
      </Typography>
      <TextField
        label="Vardas"
        size="small"
        value={paieska}
        onChange={(e) => setPaieska(e.target.value)}
        sx={{ mt: 1, mr: 2, minWidth: 220 }}
      />
      <TextField
        select
        label="Pozicija"
        size="small"
        value={pozicija}
        onChange={(e) => setPozicija(e.target.value)}
        sx={{ mt: 1, mr: 2, minWidth: 250 }}
      >
        <MenuItem value="">Visos pozicijos</MenuItem>
        {POZICIJOS.map((p) => (
          <MenuItem key={p} value={p}>
            {tekstas(p)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Vieta komandoje"
        size="small"
        value={vieta}
        onChange={(e) => setVieta(e.target.value)}
        sx={{ mt: 1, minWidth: 250 }}
      >
        <MenuItem value="STARTO_PENKETO_ZAIDEJAS" disabled={komanda.laisvosStartoVietos === 0}>
          {tekstas('STARTO_PENKETO_ZAIDEJAS')} (laisvų vietų: {komanda.laisvosStartoVietos})
        </MenuItem>
        <MenuItem value="ATSARGINIS_ZAIDEJAS">{tekstas('ATSARGINIS_ZAIDEJAS')}</MenuItem>
      </TextField>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Poz.</TableCell>
            <TableCell>Žaidėjas</TableCell>
            <TableCell>Reali komanda</TableCell>
            <TableCell>Vid.</TableCell>
            <TableCell></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {laisvi.map((z) => (
            <TableRow key={z.zaidejasId}>
              <TableCell>{tekstas(z.pozicija)}</TableCell>
              <TableCell>
                <Link to={`/zaidejai/${z.zaidejasId}?komanda=${komanda.id}&vieta=${vieta}`}>{z.vardas}</Link>
              </TableCell>
              <TableCell>{z.realiKomanda}</TableCell>
              <TableCell>{z.vidurkis ?? '—'}</TableCell>
              <TableCell>
                <Button size="small" disabled={!saukimasBaigtas} onClick={() => prideti(z.zaidejasId)}>
                  + Pridėti
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Šalinimo patvirtinimo langas */}
      <Dialog open={salinamas !== null} onClose={() => setSalinamas(null)}>
        <DialogTitle>Pašalinti žaidėją iš komandos?</DialogTitle>
        <DialogContent>
          <Typography>Žaidėjas: {salinamas?.vardas}</Typography>
          {salinamas?.kapitonas && <Typography>Jis yra kapitonas – kapitonu bus paskirtas kitas žaidėjas.</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSalinamas(null)}>Atšaukti</Button>
          <Button color="error" variant="contained" onClick={pasalinti}>
            Pašalinti
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}