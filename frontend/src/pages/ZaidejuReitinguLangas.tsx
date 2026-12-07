import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import { PuslapioAntraste } from '../components/Isdestymas'

type ZaidejoReitingas = {
  vieta: number
  id: number
  vardas: string
  pavarde: string
  pozicija: string | null
  komandosId: number | null
  komanda: string | null
  suzaista: number
  taskuVidurkis: number
}

type Komanda = {
  id: number
  pavadinimas: string
}

type Reitingai = {
  yraReitingu: boolean
  zaidejai: ZaidejoReitingas[]
  komandos: Komanda[]
}

const POZICIJOS = [
  'IZAIDEJAS',
  'ATAKUOJANTIS_GYNEJAS',
  'LENGVASIS_KRASTO_PUOLEJAS',
  'SUNKUSIS_KRASTO_PUOLEJAS',
  'VIDURIO_PUOLEJAS',
]

const EILUCIU_PUSLAPYJE = 25

function taskai(vidurkis: number) {
  return vidurkis.toLocaleString('lt-LT', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
}

// Mažosios raidės be diakritikos: „Jokić“ -> „jokic“, kad paieška rastų ir be lietuviškų raidžių
function beDiakritikos(tekstas: string) {
  return tekstas.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('lt-LT')
}

// Paieška pagal vardą ir (ar) pavardę bet kuria tvarka („james lebron“ irgi randa)
function atitinka(z: ZaidejoReitingas, ieskoma: string) {
  if (!ieskoma) return true
  const vardas = beDiakritikos(`${z.vardas ?? ''} ${z.pavarde ?? ''}`)
  return ieskoma.split(/\s+/).every((zodis) => vardas.includes(zodis))
}

// «boundary» Žaidėjų reitingų langas: PA „Peržiūrėti žaidėjų reitingus“ (IS naudotojas)
export default function ZaidejuReitinguLangas() {
  const { vartotojas } = useAuth()
  const navigate = useNavigate()
  const [pozicija, setPozicija] = useState('')
  const [komandosId, setKomandosId] = useState('')
  const [paieska, setPaieska] = useState('')
  const [reitingai, setReitingai] = useState<Reitingai | null>(null)
  const [klaida, setKlaida] = useState('')
  const [puslapis, setPuslapis] = useState(0)

  // Pakeitus filtrą reitingai užklausiami iš naujo (filtruoja Žaidėjų reitingų valdiklis)
  useEffect(() => {
    if (!vartotojas) return
    let atsaukta = false
    api
      .get<Reitingai>('/reitingai/zaidejai', {
        params: { pozicija: pozicija || undefined, komandosId: komandosId || undefined },
      })
      .then((res) => {
        if (atsaukta) return
        setReitingai(res.data)
        setKlaida('')
        setPuslapis(0)
      })
      .catch((e) => {
        if (!atsaukta) setKlaida(klaidosTekstas(e))
      })
    return () => {
      atsaukta = true
    }
  }, [vartotojas, pozicija, komandosId])

  if (!vartotojas) return <Typography>Prisijunkite.</Typography>

  // Paieška pagal vardą – čia pat, vieta (#) lieka tokia, kokia reitinge
  const zaidejai = reitingai?.zaidejai ?? []
  const ieskoma = beDiakritikos(paieska.trim())
  const rasti = zaidejai.filter((z) => atitinka(z, ieskoma))
  const rodomi = rasti.slice(puslapis * EILUCIU_PUSLAPYJE, (puslapis + 1) * EILUCIU_PUSLAPYJE)

  return (
    <>
      <PuslapioAntraste
        pavadinimas="Žaidėjų reitingai"
        aprasas="Surikiuota pagal vidutiniškai per rungtynes pelnytus taškus"
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      {reitingai && !reitingai.yraReitingu && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Reitingų dar nėra
        </Alert>
      )}

      {reitingai?.yraReitingu && (
        <>
          <Paper variant="outlined">
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', px: 2.5, py: 2 }}>
              <TextField
                size="small"
                label="Vardas arba pavardė"
                value={paieska}
                onChange={(e) => {
                  setPaieska(e.target.value)
                  setPuslapis(0)
                }}
                sx={{ minWidth: 240 }}
              />
              <TextField
                select
                size="small"
                label="Pozicija"
                value={pozicija}
                onChange={(e) => setPozicija(e.target.value)}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 240 }}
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
                size="small"
                label="Reali komanda"
                value={komandosId}
                onChange={(e) => setKomandosId(e.target.value)}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 240 }}
              >
                <MenuItem value="">Visos realios komandos</MenuItem>
                {reitingai.komandos.map((k) => (
                  <MenuItem key={k.id} value={String(k.id)}>
                    {k.pavadinimas}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Žaidėjas</TableCell>
                  <TableCell>Pozicija</TableCell>
                  <TableCell>Reali komanda</TableCell>
                  <TableCell align="right">Sužaista</TableCell>
                  <TableCell align="right">Vid. pelnyti taškai</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {zaidejai.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>Pagal pasirinktus filtrus žaidėjų nėra</TableCell>
                  </TableRow>
                )}
                {zaidejai.length > 0 && rasti.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>Žaidėjų nerasta</TableCell>
                  </TableRow>
                )}
                {rodomi.map((z) => (
                  <TableRow key={z.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/zaidejai/${z.id}`)}>
                    <TableCell>{z.vieta}</TableCell>
                    <TableCell>
                      {z.vardas} {z.pavarde}
                    </TableCell>
                    <TableCell>{tekstas(z.pozicija)}</TableCell>
                    <TableCell>{z.komanda ?? '—'}</TableCell>
                    <TableCell align="right">{z.suzaista}</TableCell>
                    <TableCell align="right">{taskai(z.taskuVidurkis)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {rasti.length > EILUCIU_PUSLAPYJE && (
              <TablePagination
                component="div"
                count={rasti.length}
                page={puslapis}
                onPageChange={(_, p) => setPuslapis(p)}
                rowsPerPage={EILUCIU_PUSLAPYJE}
                rowsPerPageOptions={[EILUCIU_PUSLAPYJE]}
                labelDisplayedRows={({ from, to, count }) => `${from}–${to} iš ${count}`}
              />
            )}
          </Paper>
        </>
      )}
    </>
  )
}
