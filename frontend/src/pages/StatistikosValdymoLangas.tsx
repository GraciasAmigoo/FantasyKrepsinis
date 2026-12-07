import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { useAuth } from '../AuthContext'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'
import { antrastesSriftas } from '../theme'

type Atnaujinimas = {
  id: number
  pradzia: string
  pabaiga: string | null
  rankinis: boolean
  sekmingas: boolean | null
  pranesimas: string | null
  rungtyniu: number
  zaidejuIrasu: number
  perskaiciuotaLygu: number
  uzklausu: number
}

type Busena = {
  vyksta: boolean
  eiga: string | null
  paskutinisAtnaujinimas: string | null
  kitasAutomatinis: string | null
  zaidejuDuomenuBazeje: number
  statistikosIrasu: number
  apiRaktasNustatytas: boolean
  panaudotaUzklausuSiandien: number
  dienosLimitas: number
  istorija: Atnaujinimas[]
}

function laikas(reiksme: string | null) {
  if (!reiksme) return '—'
  return new Date(reiksme).toLocaleString('lt-LT', { dateStyle: 'short', timeStyle: 'short' })
}

// «boundary» Statistikos valdymo langas (administratorius): PA „Atnaujinti žaidėjų statistiką“
export default function StatistikosValdymoLangas() {
  const { vartotojas } = useAuth()
  const [busena, setBusena] = useState<Busena | null>(null)
  const [klaida, setKlaida] = useState('')
  // Atnaujinimas, kurį administratorius paleido šiame lange: kai baigsis, parodomas jo rezultatas
  const [laukiamas, setLaukiamas] = useState(false)
  const [rezultatas, setRezultatas] = useState<Atnaujinimas | null>(null)

  const gauti = useCallback(async () => {
    try {
      const res = await api.get<Busena>('/admin/statistika')
      setBusena(res.data)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }, [])

  useEffect(() => {
    if (vartotojas) gauti()
  }, [vartotojas, gauti])

  // Kol atnaujinimas vyksta, kas 3 s paklausiam eigos
  useEffect(() => {
    if (!busena?.vyksta) return
    const laikmatis = setTimeout(gauti, 3000)
    return () => clearTimeout(laikmatis)
  }, [busena, gauti])

  // Paleistas atnaujinimas baigėsi – rodom rezultatą (naujausias istorijos įrašas)
  useEffect(() => {
    if (laukiamas && busena && !busena.vyksta) {
      setLaukiamas(false)
      setRezultatas(busena.istorija[0] ?? null)
    }
  }, [laukiamas, busena])

  async function atnaujinti() {
    setKlaida('')
    setRezultatas(null)
    try {
      await api.post('/admin/statistika/atnaujinti')
      const res = await api.get<Busena>('/admin/statistika')
      // Abu kartu: rezultato laukiama tik pagal naują būseną (ne pagal seną, kur dar rodomas ankstesnis įrašas)
      setBusena(res.data)
      setLaukiamas(true)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  if (!vartotojas) return <Typography>Prisijunkite.</Typography>
  if (vartotojas.role !== 'ADMINISTRATORIUS') return <Alert severity="error">Neturite teisių</Alert>
  if (!busena) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  const paskutinis = busena.istorija[0]
  const apiBusena = !busena.apiRaktasNustatytas
    ? 'Raktas nenustatytas'
    : paskutinis && paskutinis.sekmingas === false
      ? 'Klaida'
      : 'Veikia'

  const korteles = [
    { pavadinimas: 'Paskutinis atnaujinimas', reiksme: laikas(busena.paskutinisAtnaujinimas) },
    {
      pavadinimas: 'Kitas automatinis atnaujinimas',
      reiksme: busena.apiRaktasNustatytas ? laikas(busena.kitasAutomatinis) : 'Išjungtas',
    },
    {
      pavadinimas: 'Žaidėjų duomenų bazėje',
      reiksme: String(busena.zaidejuDuomenuBazeje),
      papildomai: `Rungtynių įrašų: ${busena.statistikosIrasu}`,
    },
    {
      pavadinimas: 'API būsena',
      reiksme: apiBusena,
      papildomai: `Šiandien užklausų: ${busena.panaudotaUzklausuSiandien} iš ${busena.dienosLimitas}`,
    },
  ]

  return (
    <>
      <PuslapioAntraste
        pavadinimas="Statistikos valdymas"
        aprasas="Statistika atnaujinama automatiškai kas 6 valandas"
        desine={
          <Button variant="contained" onClick={atnaujinti} disabled={busena.vyksta || !busena.apiRaktasNustatytas}>
            Atnaujinti statistiką dabar
          </Button>
        }
      />

      {!busena.apiRaktasNustatytas && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Nenustatytas statistikos API raktas. IntelliJ paleidimo konfigūracijos aplinkos kintamuosiuose įrašykite
          API_NBA_KEY ir perkraukite backend.
        </Alert>
      )}

      {busena.vyksta && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
          <Typography variant="body2" sx={{ mt: 1 }}>
            {busena.eiga ?? 'Atnaujinama…'}. Tai gali užtrukti kelias minutes: nemokamas API leidžia nedaug
            užklausų per minutę.
          </Typography>
        </Box>
      )}

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      {rezultatas &&
        (rezultatas.sekmingas ? (
          <Alert severity="success" sx={{ mb: 2 }}>
            {rezultatas.pranesimas}. Gauta rungtynių: {rezultatas.rungtyniu}, žaidėjų įrašų: {rezultatas.zaidejuIrasu},
            perskaičiuota lygų: {rezultatas.perskaiciuotaLygu}.
          </Alert>
        ) : (
          <Alert severity="error" sx={{ mb: 2 }}>
            Nepavyko atnaujinti statistikos: {rezultatas.pranesimas}
          </Alert>
        ))}

      <Grid container spacing={2}>
        {korteles.map((k) => (
          <Grid item xs={12} sm={6} md={3} key={k.pavadinimas}>
            <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
              <Typography variant="overline" component="div" color="text.disabled">
                {k.pavadinimas}
              </Typography>
              <Typography sx={{ fontFamily: antrastesSriftas, fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>
                {k.reiksme}
              </Typography>
              {k.papildomai && (
                <Typography variant="body2" color="text.secondary">
                  {k.papildomai}
                </Typography>
              )}
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Skydelis pavadinimas="Atnaujinimų istorija" sx={{ mt: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>Data ir laikas</TableCell>
              <TableCell>Būdas</TableCell>
              <TableCell>Rungtynės</TableCell>
              <TableCell>Žaidėjų įrašai</TableCell>
              <TableCell>Užklausos</TableCell>
              <TableCell>Būsena</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {busena.istorija.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>Atnaujinimų dar nebuvo</TableCell>
              </TableRow>
            )}
            {busena.istorija.map((a) => (
              <TableRow key={a.id}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{laikas(a.pradzia)}</TableCell>
                <TableCell>{a.rankinis ? 'Rankinis' : 'Automatinis'}</TableCell>
                <TableCell>{a.rungtyniu}</TableCell>
                <TableCell>{a.zaidejuIrasu}</TableCell>
                <TableCell>{a.uzklausu}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={a.sekmingas ? 'Sėkmingas' : 'Nepavyko'}
                    color={a.sekmingas ? 'success' : 'error'}
                  />
                  {a.pranesimas && (
                    <Typography variant="body2" color="text.secondary">
                      {a.pranesimas}
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Skydelis>
    </>
  )
}
