import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import {
  PozicijosZyme,
  PuslapioAntraste,
  Rodikliai,
  Rodiklis,
  Skydelis,
  grupesEilute,
  skaicius,
} from '../components/Isdestymas'
import { antrastesSriftas, spalvos } from '../theme'

type SudetiesZaidejas = {
  komandosZaidejasId: number
  zaidejasId: number
  vardas: string
  pozicija: string
  vidurkis: number | null
  kapitonas: boolean
  busena: string
  realiKomanda: string | null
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
const STARTO_PENKETAS = 5

// Lentelėse žaidėjų vardai – be pabraukimo (pabraukiama užvedus pele)
const lentelesNuorodos = { '& td a': { textDecoration: 'none' }, '& td a:hover': { textDecoration: 'underline' } }

// PA „Pridėti žaidėją į komandą“ ir „Pašalinti žaidėją iš komandos“
export default function KomandosRedagavimoForma() {
  const { id } = useParams()
  const { vartotojas } = useAuth()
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

  // Laisvi agentai atrenkami pagal paieškos kriterijus: vardą ir poziciją (geriausi – viršuje)
  const ieskomas = paieska.trim().toLowerCase()
  const laisvi = komanda.laisviAgentai
    .filter((z) => (!pozicija || z.pozicija === pozicija) && (!ieskomas || z.vardas.toLowerCase().includes(ieskomas)))
    .sort((a, b) => (b.vidurkis ?? -1) - (a.vidurkis ?? -1))
  const saukimasBaigtas = komanda.saukimoBusena === 'PASIBAIGES'

  const startas = komanda.sudetis.filter((z) => z.busena === 'STARTO_PENKETO_ZAIDEJAS')
  const atsarginiai = komanda.sudetis.filter((z) => z.busena !== 'STARTO_PENKETO_ZAIDEJAS')
  const suVidurkiu = komanda.sudetis.filter((z) => z.vidurkis != null)
  const komandosVidurkis = suVidurkiu.length
    ? suVidurkiu.reduce((suma, z) => suma + (z.vidurkis ?? 0), 0) / suVidurkiu.length
    : null

  function sudetiesEilute(z: SudetiesZaidejas) {
    return (
      <TableRow key={z.komandosZaidejasId} hover>
        <TableCell>
          <PozicijosZyme pozicija={z.pozicija} />
        </TableCell>
        <TableCell>
          <Link to={`/zaidejai/${z.zaidejasId}`}>{z.vardas}</Link>
          {z.kapitonas && (
            <Box
              component="span"
              title="Kapitonas"
              sx={{
                display: 'inline-grid',
                placeItems: 'center',
                width: 18,
                height: 18,
                ml: 0.75,
                borderRadius: 1,
                bgcolor: 'primary.main',
                color: '#fff',
                fontFamily: antrastesSriftas,
                fontWeight: 700,
                fontSize: 12,
                verticalAlign: 1,
              }}
            >
              K
            </Box>
          )}
          <Typography variant="body2" color="text.disabled">
            {tekstas(z.pozicija)}
            {z.realiKomanda && ` · ${z.realiKomanda}`}
          </Typography>
        </TableCell>
        <TableCell align="right" sx={{ fontWeight: 500 }}>
          {skaicius(z.vidurkis)}
        </TableCell>
        <TableCell align="right">
          <Button size="small" color="error" disabled={!saukimasBaigtas} onClick={() => setSalinamas(z)}>
            Pašalinti
          </Button>
        </TableCell>
      </TableRow>
    )
  }

  return (
    <>
      <PuslapioAntraste
        kelias={
          <>
            <Link to={`/lygos/${komanda.lygaId}`}>{komanda.lyga}</Link>&nbsp; / &nbsp;
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {komanda.pavadinimas}
            </Box>
          </>
        }
        pavadinimas={komanda.pavadinimas}
        aprasas={`Komandos sudėties redagavimas · savininkas ${vartotojas?.prisijungimoVardas ?? ''}`}
        desine={
          <Rodikliai>
            <Rodiklis
              pavadinimas="Keitimų langas"
              reiksme={tekstas(komanda.keitimuLangas)}
              taskas={komanda.keitimuLangas === 'ATIDARYTAS' ? 'zalias' : 'pilkas'}
            />
            <Rodiklis
              pavadinimas="Žaidėjai"
              reiksme={komanda.sudetis.length}
              is={komanda.sudetis.length + komanda.laisvosVietos}
            />
            <Rodiklis pavadinimas="Starto penketas" reiksme={startas.length} is={STARTO_PENKETAS} />
            <Rodiklis pavadinimas="Komandos vidurkis" reiksme={skaicius(komandosVidurkis)} />
          </Rodikliai>
        }
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      {!saukimasBaigtas && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Komandos sudėties keisti dar negalima: pirmiausia turi pasibaigti pradinis šaukimas.
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 460px' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        {/* Komandos sudėtis: starto penketas (su laisvomis vietomis) ir atsarginiai */}
        <Skydelis pavadinimas="Komandos sudėtis" meta="Kapitonas pažymėtas K">
          <Table sx={lentelesNuorodos}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 80 }}>Poz.</TableCell>
                <TableCell>Žaidėjas</TableCell>
                <TableCell align="right" sx={{ width: 110 }}>
                  Vid. taškai
                </TableCell>
                <TableCell sx={{ width: 120 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell colSpan={4} sx={grupesEilute}>
                  Starto penketas
                  <Box component="span" sx={{ color: 'text.disabled', fontWeight: 500, ml: 1 }}>
                    {startas.length} / {STARTO_PENKETAS}
                  </Box>
                </TableCell>
              </TableRow>
              {startas.map(sudetiesEilute)}
              {Array.from({ length: komanda.laisvosStartoVietos }, (_, i) => (
                <TableRow key={`laisva-${i}`}>
                  <TableCell>
                    <Box sx={{ width: 38, height: 22, border: '1px dashed #c9c6bd', borderRadius: 1 }} />
                  </TableCell>
                  <TableCell colSpan={3} sx={{ color: 'text.disabled', fontSize: 13 }}>
                    Laisva vieta starto penkete
                  </TableCell>
                </TableRow>
              ))}

              <TableRow>
                <TableCell colSpan={4} sx={grupesEilute}>
                  Atsarginiai
                  <Box component="span" sx={{ color: 'text.disabled', fontWeight: 500, ml: 1 }}>
                    {atsarginiai.length}
                  </Box>
                </TableCell>
              </TableRow>
              {atsarginiai.map(sudetiesEilute)}
              {atsarginiai.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} sx={{ color: 'text.disabled', fontSize: 13 }}>
                    Atsarginių žaidėjų nėra
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Skydelis>

        {/* Laisvi agentai: paieška pagal vardą ir poziciją, vieta komandoje, pridėjimas */}
        <Skydelis pavadinimas="Laisvi agentai" meta={`${komanda.laisviAgentai.length} žaidėjai`}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 170px', gap: 1.25, px: 2.5, pb: 1.75 }}>
            <TextField
              size="small"
              placeholder="Ieškoti pagal vardą"
              value={paieska}
              onChange={(e) => setPaieska(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
                      <circle cx="7" cy="7" r="5" stroke={spalvos.rasalas3} strokeWidth="1.6" fill="none" />
                      <path d="M11 11l3.5 3.5" stroke={spalvos.rasalas3} strokeWidth="1.6" />
                    </svg>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              select
              size="small"
              value={pozicija}
              onChange={(e) => setPozicija(e.target.value)}
              SelectProps={{ displayEmpty: true }}
            >
              <MenuItem value="">Visos pozicijos</MenuItem>
              {POZICIJOS.map((p) => (
                <MenuItem key={p} value={p}>
                  {tekstas(p)}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <Box sx={{ px: 2.5, pb: 1.75 }}>
            <Typography variant="body2" color="text.disabled" sx={{ mb: 0.75 }}>
              Pridėti į:
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={vieta}
              onChange={(_, v) => v && setVieta(v)}
            >
              <ToggleButton value="STARTO_PENKETO_ZAIDEJAS" disabled={komanda.laisvosStartoVietos === 0}>
                Starto penketą
                <Box component="span" sx={{ ml: 0.75, fontSize: 11.5, opacity: 0.7 }}>
                  {komanda.laisvosStartoVietos} laisvos
                </Box>
              </ToggleButton>
              <ToggleButton value="ATSARGINIS_ZAIDEJAS">Atsarginius</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Table sx={lentelesNuorodos}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 76 }}>Poz.</TableCell>
                <TableCell>Žaidėjas</TableCell>
                <TableCell align="right" sx={{ width: 60 }}>
                  Vid.
                </TableCell>
                <TableCell sx={{ width: 110 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {laisvi.map((z) => (
                <TableRow key={z.zaidejasId} hover>
                  <TableCell>
                    <PozicijosZyme pozicija={z.pozicija} />
                  </TableCell>
                  <TableCell>
                    <Link to={`/zaidejai/${z.zaidejasId}?komanda=${komanda.id}&vieta=${vieta}`}>{z.vardas}</Link>
                    <Typography variant="body2" color="text.disabled">
                      {z.realiKomanda}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 500 }}>
                    {skaicius(z.vidurkis)}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      disabled={!saukimasBaigtas}
                      onClick={() => prideti(z.zaidejasId)}
                      sx={{
                        whiteSpace: 'nowrap',
                        bgcolor: spalvos.akcentasSviesus,
                        '&:hover': { bgcolor: '#f6dccd' },
                        '&.Mui-disabled': { bgcolor: spalvos.linija2 },
                      }}
                    >
                      + Pridėti
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {laisvi.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} sx={{ color: 'text.disabled', fontSize: 13 }}>
                    Pagal paieškos kriterijus žaidėjų nerasta
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              px: 2.5,
              py: 1.5,
              borderTop: 1,
              borderColor: 'divider',
              fontSize: 12.5,
              color: 'text.disabled',
            }}
          >
            <span>
              Rodoma {laisvi.length} iš {komanda.laisviAgentai.length}
            </span>
            <span>Rūšiuota pagal vidurkį</span>
          </Box>
        </Skydelis>
      </Box>

      {/* Šalinimo patvirtinimo langas */}
      <Dialog open={salinamas !== null} onClose={() => setSalinamas(null)}>
        <DialogTitle>Pašalinti žaidėją iš komandos?</DialogTitle>
        <DialogContent>
          <Typography>Žaidėjas: {salinamas?.vardas}</Typography>
          {salinamas?.kapitonas && (
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Jis yra kapitonas – kapitonu bus paskirtas kitas žaidėjas.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setSalinamas(null)}>
            Atšaukti
          </Button>
          <Button color="error" variant="contained" onClick={pasalinti}>
            Pašalinti
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
