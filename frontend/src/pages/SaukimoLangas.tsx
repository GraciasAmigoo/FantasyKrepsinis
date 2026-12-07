import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { PuslapioAntraste, Rodikliai, Rodiklis } from '../components/Isdestymas'

// Klasifikatorių id (tokie patys kaip backend SaukimoServisas ir DB lentelėse saukimo_busena / saukimo_tipas)
const BUSENA_NEPRASIDEJES = 1
const BUSENA_VYKSTANTIS = 2
const BUSENA_PASIBAIGES = 3
const TIPAS_GYVATELE = 1
const TIPAS_ATSITIKTINIS = 2

// ---------- Tipai (atitinka GET /api/saukimas/lyga/{id} atsakymą) ----------

type LygosInfo = {
  id: number
  pavadinimas: string
  saukimoBusenaId: number
  saukimoBusena: string | null
  saukimoTipasId: number
  saukimoTipas: string | null
  laikoLimitas: number
  ratuSkaicius: number
  dabartinisEjimas: number
  visoEjimu: number
  dabartinisRatas: number
  ejimoPabaiga: string | null
  likoSekundziu: number
}

type EilesKomanda = {
  eilesNr: number
  komandaId: number
  pavadinimas: string
  savininkoId: number | null
  savininkas: string | null
}

type LaisvasZaidejas = {
  id: number
  vardas: string
  pavarde: string
  taskuVidurkis: number | null
  taskaiPerTura: number | null
  numeris: number | null
  pozicija: string | null
  sveikatosBukle: string | null
  realiKomanda: string | null
}

type Pasirinkimas = {
  ejimoNr: number
  ratas: number
  arAutomatiskas: boolean
  pasirinkimoLaikas: string | null
  komandaId: number
  komandosPavadinimas: string
  zaidejasId: number
  vardas: string
  pavarde: string
  pozicija: string | null
  realiKomanda: string | null
  taskuVidurkis: number | null
}

type ManoZaidejas = {
  id: number
  zaidejasId: number
  vardas: string
  pavarde: string
  pozicija: string | null
  realiKomanda: string | null
  taskuVidurkis: number | null
  kapitonas: boolean | null
  busenaKomandoje: string | null
}

type SaukimoDuomenys = {
  lyga: LygosInfo
  arAdministratorius: boolean
  manoKomandaId: number | null
  arManoEile: boolean
  arEileSudaryta: boolean
  dabartineKomanda: EilesKomanda | null
  eile: EilesKomanda[]
  komandos: { komandaId: number; pavadinimas: string }[]
  laisviZaidejai: LaisvasZaidejas[]
  pasauktiZaidejai: Pasirinkimas[]
  manoZaidejai: ManoZaidejas[]
}

// ---------- Pagalbinės funkcijos ----------

// DB klasifikatorių pavadinimai ateina kaip 'Izaidejas', 'Starto_penketo_zaidejas'..., o api.tekstas() raktai – didžiosiomis
const enumTekstas = (reiksme: string | null | undefined) => tekstas(reiksme ? reiksme.toUpperCase() : reiksme)

const pilnasVardas = (z: { vardas: string; pavarde: string }) => `${z.vardas} ${z.pavarde}`

const vidurkis = (v: number | null | undefined) => (v == null ? '—' : v.toFixed(1))

function formatuotiLaika(sekundes: number) {
  const m = Math.floor(sekundes / 60)
  const s = sekundes % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatuotiPasirinkimoLaika(reiksme: string | null) {
  if (!reiksme) return ''
  const d = new Date(reiksme)
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString('lt-LT')
}

export default function SaukimoLangas() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [duomenys, setDuomenys] = useState<SaukimoDuomenys | null>(null)
  const [kraunasi, setKraunasi] = useState(true)
  const [klaida, setKlaida] = useState('') // klaida, kai lango išvis nepavyko gauti
  const [ryseKlaida, setRyseKlaida] = useState('') // klaida atnaujinant jau parodytą langą
  const [veiksmoKlaida, setVeiksmoKlaida] = useState('') // klaida po mygtuko paspaudimo
  const [veikia, setVeikia] = useState(false)

  // Laikmatis: serveris grąžina likusias sekundes užklausos momentu, toliau skaičiuojame naršyklėje
  const [gautaLaiku, setGautaLaiku] = useState(() => Date.now())
  const [dabar, setDabar] = useState(() => Date.now())

  // Krepšininkų filtrai
  const [paieska, setPaieska] = useState('')
  const [pozicijaFiltras, setPozicijaFiltras] = useState('')

  // Administratoriaus nustatymai prieš pradedant šaukimą
  const [laikoLimitas, setLaikoLimitas] = useState('')
  const [ratuSkaicius, setRatuSkaicius] = useState('')
  const [saukimoTipas, setSaukimoTipas] = useState(String(TIPAS_GYVATELE))
  const nustatymaiUzpildyti = useRef(false)

  const priimti = useCallback((d: SaukimoDuomenys) => {
    setDuomenys(d)
    setGautaLaiku(Date.now())
    setDabar(Date.now())
    // Nustatymų laukus vieną kartą užpildome lygos reikšmėmis
    if (!nustatymaiUzpildyti.current) {
      nustatymaiUzpildyti.current = true
      setLaikoLimitas(String(d.lyga.laikoLimitas))
      setRatuSkaicius(String(d.lyga.ratuSkaicius))
      setSaukimoTipas(String(d.lyga.saukimoTipasId))
    }
  }, [])

  const atnaujinti = useCallback(async () => {
    try {
      const res = await api.get<SaukimoDuomenys>(`/saukimas/lyga/${id}`)
      priimti(res.data)
      setKlaida('')
      setRyseKlaida('')
    } catch (e) {
      const tekstasKlaidos = klaidosTekstas(e)
      // Jei langas jau parodytas, jo nenaikiname dėl vienkartinės tinklo klaidos
      setKlaida(prev => prev || tekstasKlaidos)
      setRyseKlaida(tekstasKlaidos)
    }
  }, [id, priimti])

  // Pirmas užkrovimas
  useEffect(() => {
    nustatymaiUzpildyti.current = false
    setDuomenys(null)
    setKlaida('')
    setKraunasi(true)
    atnaujinti().finally(() => setKraunasi(false))
  }, [atnaujinti])

  const busenaId = duomenys?.lyga.saukimoBusenaId

  // Periodinis atnaujinimas: kad matytume kitų dalyvių ėjimus ir automatinius priskyrimus
  useEffect(() => {
    if (busenaId === undefined || busenaId === BUSENA_PASIBAIGES) return
    const t = setInterval(atnaujinti, busenaId === BUSENA_VYKSTANTIS ? 2000 : 5000)
    return () => clearInterval(t)
  }, [busenaId, atnaujinti])

  // Laikmačio tiksėjimas
  useEffect(() => {
    if (busenaId !== BUSENA_VYKSTANTIS) return
    const t = setInterval(() => setDabar(Date.now()), 500)
    return () => clearInterval(t)
  }, [busenaId])

  const pozicijos = useMemo(() => {
    const aibe = new Set<string>()
    duomenys?.laisviZaidejai.forEach(z => z.pozicija && aibe.add(z.pozicija))
    return Array.from(aibe)
  }, [duomenys])

  const filtruoti = useMemo(() => {
    const q = paieska.trim().toLowerCase()
    return (duomenys?.laisviZaidejai ?? []).filter(z => {
      if (pozicijaFiltras && z.pozicija !== pozicijaFiltras) return false
      if (!q) return true
      return [pilnasVardas(z), z.realiKomanda ?? ''].some(t => t.toLowerCase().includes(q))
    })
  }, [duomenys, paieska, pozicijaFiltras])

  async function vykdyti(veiksmas: () => Promise<{ data: SaukimoDuomenys }>) {
    setVeikia(true)
    setVeiksmoKlaida('')
    try {
      const res = await veiksmas()
      priimti(res.data)
    } catch (e) {
      setVeiksmoKlaida(klaidosTekstas(e))
      atnaujinti() // būsena galėjo pasikeisti (pvz., laikas pasibaigė ir žaidėją jau priskyrė sistema)
    } finally {
      setVeikia(false)
    }
  }

  const sudarytiEile = () => vykdyti(() => api.post<SaukimoDuomenys>(`/saukimas/lyga/${id}/eile`))

  function pradeti() {
    const laikas = Number(laikoLimitas)
    const ratai = Number(ratuSkaicius)
    if (!Number.isInteger(laikas) || laikas < 5 || laikas > 600) {
      setVeiksmoKlaida('Laiko limitas turi būti sveikas skaičius nuo 5 iki 600 sekundžių')
      return
    }
    if (!Number.isInteger(ratai) || ratai < 1 || ratai > 15) {
      setVeiksmoKlaida('Ratų skaičius turi būti sveikas skaičius nuo 1 iki 15')
      return
    }
    vykdyti(() =>
      api.post<SaukimoDuomenys>(`/saukimas/lyga/${id}/pradeti`, {
        laikoLimitas: laikas,
        ratuSkaicius: ratai,
        saukimoTipas: Number(saukimoTipas),
      }),
    )
  }

  const pasirinkti = (zaidejasId: number) =>
    vykdyti(() => api.post<SaukimoDuomenys>(`/saukimas/lyga/${id}/pasirinkti`, { zaidejasId }))

  // ---------- Atvaizdavimas ----------

  if (kraunasi) return <CircularProgress />
  if (klaida && !duomenys) return <Alert severity="error">{klaida}</Alert>
  if (!duomenys) return <Alert severity="info">Šaukimo langas nerastas.</Alert>

  const { lyga } = duomenys
  const nepradetas = lyga.saukimoBusenaId === BUSENA_NEPRASIDEJES
  const vyksta = lyga.saukimoBusenaId === BUSENA_VYKSTANTIS
  const pasibaiges = lyga.saukimoBusenaId === BUSENA_PASIBAIGES

  const liko = vyksta
    ? Math.max(0, lyga.likoSekundziu - Math.floor(Math.max(0, dabar - gautaLaiku) / 1000))
    : 0
  const galiPasirinkti = vyksta && duomenys.arManoEile && liko > 0 && !veikia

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
        pavadinimas={`${lyga.pavadinimas} – šaukimas`}
        aprasas={`Tipas: ${enumTekstas(lyga.saukimoTipas)} · laiko limitas ${lyga.laikoLimitas} s · ratų: ${lyga.ratuSkaicius}`}
        desine={
          <Rodikliai>
            <Rodiklis
              pavadinimas="Būsena"
              reiksme={enumTekstas(lyga.saukimoBusena)}
              taskas={vyksta ? 'zalias' : 'pilkas'}
            />
            {vyksta && <Rodiklis pavadinimas="Ėjimas" reiksme={lyga.dabartinisEjimas} is={lyga.visoEjimu} />}
            {vyksta && <Rodiklis pavadinimas="Ratas" reiksme={lyga.dabartinisRatas} is={lyga.ratuSkaicius} />}
          </Rodikliai>
        }
      />

      {veiksmoKlaida && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setVeiksmoKlaida('')}>
          {veiksmoKlaida}
        </Alert>
      )}
      {ryseKlaida && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Nepavyko atnaujinti duomenų: {ryseKlaida}
        </Alert>
      )}

      {/* ---- Šaukimo būsena ---- */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          {nepradetas && (
            <>
              <Typography variant="h6">Šaukimas dar neprasidėjo</Typography>
              <Typography sx={{ mb: 2 }}>
                Šaukimą pradeda lygos administratorius. Pradėjus, komandos pagal eilę po vieną renkasi realius krepšininkus.
              </Typography>

              {duomenys.arAdministratorius ? (
                <>
                  <Typography variant="subtitle1" sx={{ mb: 1 }}>
                    Lygos administratoriui
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
                    <TextField
                      label="Laiko limitas (s)"
                      size="small"
                      value={laikoLimitas}
                      onChange={e => setLaikoLimitas(e.target.value)}
                      helperText="5–600"
                    />
                    <TextField
                      label="Ratų skaičius"
                      size="small"
                      value={ratuSkaicius}
                      onChange={e => setRatuSkaicius(e.target.value)}
                      helperText="1–15"
                    />
                    <TextField
                      select
                      label="Šaukimo tipas"
                      size="small"
                      sx={{ minWidth: 160 }}
                      value={saukimoTipas}
                      onChange={e => setSaukimoTipas(e.target.value)}
                    >
                      <MenuItem value={String(TIPAS_GYVATELE)}>Gyvatėlė</MenuItem>
                      <MenuItem value={String(TIPAS_ATSITIKTINIS)}>Atsitiktinis</MenuItem>
                    </TextField>
                  </Stack>

                  <Stack direction="row" spacing={2}>
                    <Button variant="outlined" onClick={sudarytiEile} disabled={veikia}>
                      {duomenys.arEileSudaryta ? 'Sudaryti eilę iš naujo' : 'Atsitiktinai sudaryti eilę'}
                    </Button>
                    <Button variant="contained" onClick={pradeti} disabled={veikia || !duomenys.arEileSudaryta}>
                      Pradėti šaukimą
                    </Button>
                  </Stack>
                  {!duomenys.arEileSudaryta && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Prieš pradedant reikia sudaryti šaukimo eilę (lygoje turi būti bent 2 komandos).
                    </Typography>
                  )}
                </>
              ) : (
                <Alert severity="info">Laukiama, kol lygos administratorius pradės šaukimą.</Alert>
              )}
            </>
          )}

          {vyksta && (
            <>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }}>
                <Box sx={{ textAlign: 'center', minWidth: 140 }}>
                  <Typography variant="h2" color={liko <= 10 ? 'error' : 'text.primary'}>
                    {formatuotiLaika(liko)}
                  </Typography>
                  <Typography variant="body2">liko iki ėjimo pabaigos</Typography>
                </Box>
                <Box>
                  <Typography variant="h6">
                    Ėjimas {lyga.dabartinisEjimas} / {lyga.visoEjimu} · Ratas {lyga.dabartinisRatas} / {lyga.ratuSkaicius}
                  </Typography>
                  <Typography>
                    Dabar renkasi: <strong>{duomenys.dabartineKomanda?.pavadinimas ?? '—'}</strong>
                    {duomenys.dabartineKomanda?.savininkas ? ` (${duomenys.dabartineKomanda.savininkas})` : ''}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Nepasirinkus žaidėjo laiku, sistema jį priskirs automatiškai.
                  </Typography>
                </Box>
              </Stack>

              {duomenys.arManoEile ? (
                <Alert severity="success" sx={{ mt: 2 }}>
                  Jūsų eilė! Pasirinkite krepšininką iš laisvų žaidėjų sąrašo.
                </Alert>
              ) : duomenys.manoKomandaId == null ? (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Šioje lygoje neturite komandos, todėl galite tik stebėti šaukimą.
                </Alert>
              ) : (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Laukiama kitos komandos ėjimo.
                </Alert>
              )}
            </>
          )}

          {pasibaiges && (
            <Alert severity="success">
              Šaukimas pasibaigė. Savo komandą galite peržiūrėti ir tvarkyti komandos redagavimo lange.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* ---- Šaukimo eilė ---- */}
      {duomenys.eile.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Šaukimo eilė
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {duomenys.eile.map(k => (
                <Chip
                  key={k.komandaId}
                  label={`${k.eilesNr}. ${k.pavadinimas}`}
                  color={vyksta && duomenys.dabartineKomanda?.komandaId === k.komandaId ? 'primary' : 'default'}
                  variant={k.komandaId === duomenys.manoKomandaId ? 'outlined' : 'filled'}
                />
              ))}
            </Stack>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {lyga.saukimoTipasId === TIPAS_GYVATELE
                ? 'Gyvatėlė: lyginiais ratais eilė apsisuka. Jūsų komanda pažymėta rėmeliu.'
                : 'Atsitiktinis: visus ratus eilė ta pati. Jūsų komanda pažymėta rėmeliu.'}
            </Typography>
          </CardContent>
        </Card>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' }, gap: 3 }}>
        {/* ---- Laisvi krepšininkai ---- */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Laisvi krepšininkai ({filtruoti.length})
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
              <TextField
                size="small"
                label="Paieška (vardas, komanda)"
                value={paieska}
                onChange={e => setPaieska(e.target.value)}
                sx={{ flexGrow: 1 }}
              />
              <TextField
                select
                size="small"
                label="Pozicija"
                value={pozicijaFiltras}
                onChange={e => setPozicijaFiltras(e.target.value)}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value="">Visos</MenuItem>
                {pozicijos.map(p => (
                  <MenuItem key={p} value={p}>
                    {enumTekstas(p)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TableContainer sx={{ maxHeight: 480 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Žaidėjas</TableCell>
                    <TableCell>Pozicija</TableCell>
                    <TableCell>Reali komanda</TableCell>
                    <TableCell align="right">Vid. VT</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtruoti.map(z => (
                    <TableRow key={z.id} hover>
                      <TableCell>
                        {pilnasVardas(z)}
                        {z.sveikatosBukle && z.sveikatosBukle.toUpperCase() !== 'SVEIKAS' && (
                          <Chip size="small" color="error" label={enumTekstas(z.sveikatosBukle)} sx={{ ml: 1 }} />
                        )}
                      </TableCell>
                      <TableCell>{enumTekstas(z.pozicija)}</TableCell>
                      <TableCell>{z.realiKomanda ?? '—'}</TableCell>
                      <TableCell align="right">{vidurkis(z.taskuVidurkis)}</TableCell>
                      <TableCell align="right">
                        <Button size="small" variant="contained" disabled={!galiPasirinkti} onClick={() => pasirinkti(z.id)}>
                          Pasirinkti
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtruoti.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5}>Laisvų krepšininkų pagal šiuos kriterijus nėra.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        <Stack spacing={3}>
          {/* ---- Paskutiniai pasirinkimai ---- */}
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Paskutiniai pasirinkimai
              </Typography>
              {duomenys.pasauktiZaidejai.length === 0 ? (
                <Typography>Kol kas niekas nepasirinktas.</Typography>
              ) : (
                <TableContainer sx={{ maxHeight: 280 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>#</TableCell>
                        <TableCell>Komanda</TableCell>
                        <TableCell>Žaidėjas</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {duomenys.pasauktiZaidejai.map(p => (
                        <TableRow key={p.ejimoNr}>
                          <TableCell>{p.ejimoNr}</TableCell>
                          <TableCell>{p.komandosPavadinimas}</TableCell>
                          <TableCell>
                            {pilnasVardas(p)}
                            {p.arAutomatiskas && (
                              <Chip
                                size="small"
                                label="Automatiškai"
                                title={formatuotiPasirinkimoLaika(p.pasirinkimoLaikas)}
                                sx={{ ml: 1 }}
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>

          {/* ---- Mano komanda ---- */}
          {duomenys.manoKomandaId != null && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  Mano komanda ({duomenys.manoZaidejai.length})
                </Typography>
                {duomenys.manoZaidejai.length === 0 ? (
                  <Typography>Dar nepasirinkote nė vieno krepšininko.</Typography>
                ) : (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Žaidėjas</TableCell>
                        <TableCell>Pozicija</TableCell>
                        <TableCell>Statusas</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {duomenys.manoZaidejai.map(z => (
                        <TableRow key={z.id}>
                          <TableCell>
                            {pilnasVardas(z)}
                            {z.kapitonas && <Chip size="small" color="primary" label="C" sx={{ ml: 1 }} />}
                          </TableCell>
                          <TableCell>{enumTekstas(z.pozicija)}</TableCell>
                          <TableCell>{enumTekstas(z.busenaKomandoje)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </Stack>
      </Box>
    </Box>
  )
}