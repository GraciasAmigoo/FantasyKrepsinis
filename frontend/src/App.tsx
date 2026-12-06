import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom'
import {
  AppBar,
  Badge,
  Box,
  InputAdornment,
  Toolbar,
  Typography,
  Button,
  Container,
  FormControl,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material'
import { useAuth } from './AuthContext'
import { useLyga } from './LygaContext'
import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import { antrastesSriftas } from './theme'

import PagrindinisLangas from './pages/PagrindinisLangas'
import PrisijungimoForma from './pages/PrisijungimoForma'
import RegistracijosForma from './pages/RegistracijosForma'
import PrisijungimoPrieLygosLangas from './pages/PrisijungimoPrieLygosLangas'
// Dovydo R. dalis
import PaskyrosAutentifikavimoLangas from './pages/PaskyrosAutentifikavimoLangas'
import KodoIvedimoLangas from './pages/KodoIvedimoLangas'
import LygosKurimoForma from './pages/LygosKurimoForma'
import AdministruojamuLyguLangas from './pages/AdministruojamuLyguLangas'
import LygosRedagavimoLangas from './pages/LygosRedagavimoLangas'
import LygosLangas from './pages/LygosLangas'
import KomandosRedagavimoForma from './pages/KomandosRedagavimoForma'
import ZaidejoProfilioLangas from './pages/ZaidejoProfilioLangas'
import NaudotojuSarasoLangas from './pages/NaudotojuSarasoLangas'
import RoliuPriskyrimoForma from './pages/RoliuPriskyrimoForma'
import KomandosPerziurosLangas from './pages/KomandosPerziurosLangas'

import PokalbiuLangas from './pages/PokalbiuLangas'
import NaujoPokalbioLangas from './pages/NaujoPokalbioLangas'
import PokalbioLangas from './pages/PokalbioLangas'

import MainuLangas from './pages/MainuLangas'
import MainuPasiulymoForma from './pages/MainuPasiulymoForma'

import BlokavimoPuslapis from './pages/BlokavimoPuslapis'

// Martyno G. dalis
import StatistikosValdymoLangas from './pages/StatistikosValdymoLangas'
import ZaidejuReitinguLangas from './pages/ZaidejuReitinguLangas'
import KomanduReitinguLangas from './pages/KomanduReitinguLangas'
import TaskuFormulesLangas from './pages/TaskuFormulesLangas'

// Šaukimas (Rokas K.)
import SaukimoLangas from './pages/SaukimoLangas'

type Bausmes = {
  blokas: {
    pranesimas: string
    pabaiga: string | null
    liekaMinuciu: number | null
    neterminuotai: boolean
  } | null
  ispejimai: { id: number; pranesimas: string; data: string }[]
}

export default function App() {
  const { vartotojas, atsijungti } = useAuth()
  const { manoLygos, pasirinktaLyga, setPasirinktaLyga } = useLyga()
  const navigate = useNavigate()
  const location = useLocation()
  const kelias = location.pathname

  // Viršutinės juostos mygtukas: aktyvus puslapis pabraukiamas oranžine linija
  const nav = (aktyvus: boolean) => ({
    color: aktyvus ? '#fff' : '#b9bdc6',
    borderRadius: 0,
    height: 56,
    px: 1.5,
    fontSize: 13.5,
    borderBottom: '2px solid',
    borderColor: aktyvus ? 'primary.main' : 'transparent',
    '&:hover': { color: '#fff', backgroundColor: 'transparent' },
  })
  // Dešinėje juostos pusėje esantys elementai (lyga, naudotojas) – išdėstomi su CSS „order“
  const desineje = (eile: number) => ({ order: eile })

  const [bausmes, setBausmes] = useState<Bausmes>({ blokas: null, ispejimai: [] })
  const [naujosZinutes, setNaujosZinutes] = useState(0)
  const [mainaiPagalLyga, setMainaiPagalLyga] = useState<Record<string, number>>({})

  // Šias funkcijas matys tik paprasti naudotojai ir lygų administratoriai
  const galiMatytiLygas =
    vartotojas?.role === 'IS_NAUDOTOJAS' ||
    vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  // Aktyvūs mainų pasiūlymai pasirinktoje lygoje ir visose lygose
  const naujiMainai =
    pasirinktaLyga !== '' ? mainaiPagalLyga[String(pasirinktaLyga)] ?? 0 : 0
  const mainaiViso = Object.values(mainaiPagalLyga).reduce((s, n) => s + n, 0)

  // Įspėjimai ir blokavimas
  const uzkrautiBausmes = useCallback(() => {
    api.get('/bausmes/mano')
      .then(res => setBausmes(res.data))
      .catch(() => { /* ignoruojame */ })
  }, [])

  useEffect(() => {
    if (!vartotojas) {
      setBausmes({ blokas: null, ispejimai: [] })
      return
    }

    uzkrautiBausmes()                                       // iškart prisijungus
    const laikmatis = setInterval(uzkrautiBausmes, 30000)   // kas 30 s
    const klausytojas = () => uzkrautiBausmes()             // kai backend atmeta užklausą dėl blokavimo
    window.addEventListener('uzblokuotas', klausytojas)

    return () => {
      clearInterval(laikmatis)
      window.removeEventListener('uzblokuotas', klausytojas)
    }
  }, [vartotojas, uzkrautiBausmes])

  // Neperskaitytos žinutės ir aktyvūs mainai
  const uzkrautiPranesimus = useCallback(() => {
    api.get('/pokalbiai/neperskaitytos')
      .then(res => setNaujosZinutes(res.data.kiekis ?? 0))
      .catch(() => { /* ignoruojame */ })

    api.get('/mainai/aktyvus')
      .then(res => setMainaiPagalLyga(res.data ?? {}))
      .catch(() => { /* ignoruojame */ })
  }, [])

  useEffect(() => {
    if (!vartotojas) {
      setNaujosZinutes(0)
      setMainaiPagalLyga({})
      return
    }

    uzkrautiPranesimus()                                       // iškart prisijungus
    const laikmatis = setInterval(uzkrautiPranesimus, 15000)   // kas 15 s
    window.addEventListener('pranesimai', uzkrautiPranesimus)  // kai langai praneša apie pasikeitimus

    return () => {
      clearInterval(laikmatis)
      window.removeEventListener('pranesimai', uzkrautiPranesimus)
    }
  }, [vartotojas, uzkrautiPranesimus])

  // Perkrauname skaičius ir pasikeitus puslapiui (atidarius pokalbį, atsakius į mainus)
  useEffect(() => {
    if (vartotojas) uzkrautiPranesimus()
  }, [location.pathname, vartotojas, uzkrautiPranesimus])

  async function supratau() {
    const pirmas = bausmes.ispejimai[0]
    if (!pirmas) return
    try {
      await api.post(`/bausmes/${pirmas.id}/perziureta`)
    } catch {
      /* ignoruojame */
    }
    setBausmes(b => ({ ...b, ispejimai: b.ispejimai.slice(1) }))
  }

  async function paspaustaAtsijungti() {
    await atsijungti() // LygaContext pats išsivalo, kai vartotojas tampa null
    setBausmes({ blokas: null, ispejimai: [] })
    setNaujosZinutes(0)
    setMainaiPagalLyga({})
    navigate('/')
  }

  // Užblokuotas naudotojas mato tik pranešimą ir gali atsijungti
  if (vartotojas && bausmes.blokas) {
    return (
      <>
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Fantasy krepšinis
            </Typography>
            <Typography sx={{ mx: 2 }}>
              {vartotojas.prisijungimoVardas}
            </Typography>
            <Button color="inherit" onClick={paspaustaAtsijungti}>
              Atsijungti
            </Button>
          </Toolbar>
        </AppBar>
        <Container sx={{ mt: 4 }}>
          <BlokavimoPuslapis blokas={bausmes.blokas} />
        </Container>
      </>
    )
  }

  return (
    <>
      {/* Administratoriaus įspėjimas */}
      <Dialog open={bausmes.ispejimai.length > 0}>
        <DialogTitle>Administratoriaus įspėjimas</DialogTitle>
        <DialogContent>
          <Typography sx={{ whiteSpace: 'pre-wrap' }}>
            {bausmes.ispejimai[0]?.pranesimas}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={supratau}>
            Supratau
          </Button>
        </DialogActions>
      </Dialog>

      <AppBar position="static">
        <Toolbar sx={{ '&.MuiToolbar-root': { minHeight: 56 } }}>
          <Box
            component={Link}
            to="/"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              mr: 3,
              color: '#fff',
              textDecoration: 'none',
              fontFamily: antrastesSriftas,
              fontWeight: 700,
              fontSize: 22,
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap'
            }}
          >
            <Box component="span" sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: 'primary.main' }} />
            Fantasy krepšinis
          </Box>

          {/* Tarpas: viskas su order >= 1 atsiduria dešinėje */}
          <Box sx={{ flexGrow: 1, order: 1 }} />

          {vartotojas ? (
            <>
              {/* Pokalbiai matomi visoms rolėms, įskaitant administratorių */}
              <Badge
                badgeContent={naujosZinutes}
                color="primary"
                max={99}
                sx={{ mr: 1, '& .MuiBadge-badge': { top: 15, right: 0 } }}
              >
                <Button color="inherit" component={Link} to="/pokalbiai" sx={nav(kelias.startsWith('/pokalbiai'))}>
                  Pokalbiai
                </Button>
              </Badge>

              {galiMatytiLygas && (
                <>
                    <Button
                      color="inherit"
                      component={Link}
                      to="/lygos"
                      size="small"
                      sx={{
                        ...desineje(2),
                        color: '#e8e9ec',
                        border: '1px solid #3a3f4a',
                        px: 1.5,
                        mr: 1,
                        '&:hover': { borderColor: '#5a606c', backgroundColor: 'transparent' }
                      }}
                    >
                      Prisijunkite prie lygos
                    </Button>

                    <FormControl
                      size="small"
                      sx={{
                        ...desineje(2),
                        minWidth: 180,
                        mr: 2,
                        '& .MuiOutlinedInput-root': {
                          color: '#e8e9ec',
                          backgroundColor: 'transparent',
                          fontSize: 13.5,
                          '& fieldset': { borderColor: '#3a3f4a' },
                          '&:hover fieldset': { borderColor: '#5a606c' },
                          '&.Mui-focused fieldset': { borderColor: '#8a8f99', borderWidth: 1 }
                        },
                        '& .MuiSvgIcon-root': { color: '#8a8f99' }
                      }}
                    >
                      <Select
                        value={pasirinktaLyga}
                        onChange={e => setPasirinktaLyga(Number(e.target.value))}
                        startAdornment={
                          <InputAdornment
                            position="start"
                            sx={{
                              '& .MuiTypography-root': {
                                color: '#8a8f99',
                                fontSize: 11,
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em'
                              }
                            }}
                          >
                            Lyga
                          </InputAdornment>
                        }
                      >
                        {manoLygos.map(lyga => {
                          const nauji = mainaiPagalLyga[String(lyga.id)] ?? 0
                          return (
                            <MenuItem key={lyga.id} value={lyga.id}>
                              {lyga.pavadinimas}
                            </MenuItem>
                          )
                        })}
                      </Select>
                    </FormControl>
                  

                  {/* Ženkliukas rodo visų lygų sumą, o pasirinktos lygos skaičius matomas lygų sąraše */}

                    <Button
                      color="inherit"
                      sx={nav(kelias.includes('/mainai'))}
                      onClick={() => {
                        if (pasirinktaLyga !== '') {
                          navigate(`/lygos/${pasirinktaLyga}/mainai`)
                        } else {
                          navigate('/lygos')
                        }
                      }}
                    >
                      Mainai{naujiMainai > 0 && mainaiViso !== naujiMainai ? ` (${naujiMainai})` : ''}
                    </Button>

                  <Button
                    color="inherit"
                    sx={nav(kelias.endsWith('/saukimas'))}
                    onClick={() => {
                      if (pasirinktaLyga !== '') {
                        navigate(`/lygos/${pasirinktaLyga}/saukimas`)
                      } else {
                        navigate('/lygos')
                      }
                    }}
                  >
                    Šaukimas
                  </Button>
                </>
              )}

              {/* Martyno G. dalis: komandų ir žaidėjų reitingai */}
              {vartotojas.role !== 'ADMINISTRATORIUS' && (
                <Button color="inherit" component={Link} to="/reitingai/komandos" sx={nav(kelias === '/reitingai/komandos')}>
                  Komandų reitingai
                </Button>
              )}

              <Button color="inherit" component={Link} to="/reitingai/zaidejai" sx={nav(kelias === '/reitingai/zaidejai')}>
                Žaidėjų reitingai
              </Button>

              {/* Martyno G. dalis: administratoriaus statistikos valdymas */}
              {vartotojas.role === 'ADMINISTRATORIUS' && (
                <Button color="inherit" component={Link} to="/statistika" sx={nav(kelias === '/statistika')}>
                  Statistika
                </Button>
              )}

              <Box sx={{ ...desineje(3), display: 'flex', alignItems: 'center', gap: 1.25, mx: 1, fontSize: 13.5, color: '#d5d7dc' }}>
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    bgcolor: '#2a2f39',
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 600,
                    fontSize: 12,
                    textTransform: 'uppercase'
                  }}
                >
                  {vartotojas.prisijungimoVardas.charAt(0)}
                </Box>
                {vartotojas.prisijungimoVardas}
              </Box>

              <Button
                color="inherit"
                onClick={paspaustaAtsijungti}
                sx={{ ...desineje(4), color: '#b9bdc6', '&:hover': { color: '#fff' } }}
              >
                Atsijungti
              </Button>
            </>
          ) : (
            <>
              <Button
                color="inherit"
                component={Link}
                to="/prisijungimas"
                sx={{ ...desineje(2), color: '#d5d7dc', mr: 1 }}
              >
                Prisijungti
              </Button>

              <Button
                variant="contained"
                component={Link}
                to="/registracija"
                sx={desineje(3)}
              >
                Registruotis
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 4, mb: 6 }}>
        <Routes>
          <Route path="/" element={<PagrindinisLangas />} />
          <Route path="/prisijungimas" element={<PrisijungimoForma />} />
          <Route path="/registracija" element={<RegistracijosForma />} />

          {/* Dovydo R. dalis */}
          <Route path="/autentifikavimas" element={<PaskyrosAutentifikavimoLangas />} />
          <Route path="/kodas" element={<KodoIvedimoLangas />} />
          <Route path="/lygos/nauja" element={<LygosKurimoForma />} />
          <Route path="/lygos" element={<PrisijungimoPrieLygosLangas />} />
          <Route path="/lygos/prisijungti" element={<PrisijungimoPrieLygosLangas />} />
          <Route path="/administruojamos-lygos" element={<AdministruojamuLyguLangas />} />
          <Route path="/lygos/:id" element={<LygosLangas />} />
          <Route path="/lygos/:id/redagavimas" element={<LygosRedagavimoLangas />} />
          <Route path="/komandos/:id/redagavimas" element={<KomandosRedagavimoForma />} />
          <Route path="/zaidejai/:id" element={<ZaidejoProfilioLangas />} />
          <Route path="/naudotojai" element={<NaudotojuSarasoLangas />} />
          <Route path="/naudotojai/:id/role" element={<RoliuPriskyrimoForma />} />

          {/* Pokalbiai */}
          <Route path="/pokalbiai" element={<PokalbiuLangas />} />
          <Route path="/pokalbiai/naujas" element={<NaujoPokalbioLangas />} />
          <Route path="/pokalbiai/:id" element={<PokalbioLangas />} />

          {/* Lygos komandos */}
          <Route path="/komandos/:id" element={<KomandosPerziurosLangas />} />

          {/* Mainai */}
          <Route path="/lygos/:id/mainai" element={<MainuLangas />} />
          <Route path="/lygos/:id/mainai/nauji" element={<MainuPasiulymoForma />} />

          {/* Martyno G. dalis */}
          <Route path="/statistika" element={<StatistikosValdymoLangas />} />
          <Route path="/reitingai/zaidejai" element={<ZaidejuReitinguLangas />} />
          <Route path="/reitingai/komandos" element={<KomanduReitinguLangas />} />
          <Route path="/lygos/:id/formule" element={<TaskuFormulesLangas />} />

          {/* Šaukimas */}
          <Route path="/lygos/:id/saukimas" element={<SaukimoLangas />} />
        </Routes>
      </Container>
    </>
  )
}