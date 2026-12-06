import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom'
import {
  AppBar,
  Badge,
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
        <Toolbar>
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              flexGrow: 1,
              color: 'inherit',
              textDecoration: 'none'
            }}
          >
            Fantasy krepšinis
          </Typography>

          {vartotojas ? (
            <>
              {/* Pokalbiai matomi visoms rolėms, įskaitant administratorių */}
              <Badge
                badgeContent={naujosZinutes}
                color="error"
                max={99}
                sx={{ mr: 2 }}
              >
                <Button color="inherit" component={Link} to="/pokalbiai">
                  Pokalbiai
                </Button>
              </Badge>

              {galiMatytiLygas && (
                <>
                  {manoLygos.length === 0 ? (
                    <Button
                      color="inherit"
                      component={Link}
                      to="/lygos"
                    >
                      Prisijunkite prie lygos
                    </Button>
                  ) : (
                    <FormControl
                      size="small"
                      sx={{
                        minWidth: 150,
                        mx: 1,
                        '& .MuiOutlinedInput-root': {
                          color: 'white',
                          '& fieldset': { borderColor: 'white' },
                          '&:hover fieldset': { borderColor: 'white' }
                        },
                        '& .MuiSvgIcon-root': { color: 'white' }
                      }}
                    >
                      <Select
                        value={pasirinktaLyga}
                        onChange={e => setPasirinktaLyga(Number(e.target.value))}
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
                  )}

                  {/* Ženkliukas rodo visų lygų sumą, o pasirinktos lygos skaičius matomas lygų sąraše */}

                    <Button
                      color="inherit"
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
                <Button color="inherit" component={Link} to="/reitingai/komandos">
                  Komandų reitingai
                </Button>
              )}

              <Button color="inherit" component={Link} to="/reitingai/zaidejai">
                Žaidėjų reitingai
              </Button>

              {/* Martyno G. dalis: administratoriaus statistikos valdymas */}
              {vartotojas.role === 'ADMINISTRATORIUS' && (
                <Button color="inherit" component={Link} to="/statistika">
                  Statistika
                </Button>
              )}

              <Typography sx={{ mx: 2 }}>
                {vartotojas.prisijungimoVardas}
              </Typography>

              <Button
                color="inherit"
                onClick={paspaustaAtsijungti}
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
              >
                Prisijungti
              </Button>

              <Button
                color="inherit"
                component={Link}
                to="/registracija"
              >
                Registruotis
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 4 }}>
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