import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import {
  AppBar,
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
import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

import PagrindinisLangas from './pages/PagrindinisLangas'
import PrisijungimoForma from './pages/PrisijungimoForma'
import RegistracijosForma from './pages/RegistracijosForma'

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
import LygosKomandosLangas from './pages/LygosKomandosLangas'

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

type Lyga = {
  id: number
  pavadinimas: string
}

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
  const navigate = useNavigate()

  const [manoLygos, setManoLygos] = useState<Lyga[]>([])
  const [pasirinktaLyga, setPasirinktaLyga] = useState<number | ''>('')
  const [bausmes, setBausmes] = useState<Bausmes>({ blokas: null, ispejimai: [] })

  // Šias funkcijas matys tik paprasti naudotojai ir lygų administratoriai
  const galiMatytiLygas =
    vartotojas?.role === 'IS_NAUDOTOJAS' ||
    vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  useEffect(() => {
    if (!vartotojas || !galiMatytiLygas) {
      setManoLygos([])
      setPasirinktaLyga('')
      return
    }

    api.get('/lygos/mano')
      .then(res => {
        const lygos: Lyga[] = res.data
        setManoLygos(lygos)
        setPasirinktaLyga(lygos.length > 0 ? lygos[0].id : '')
      })
      .catch(error => {
        console.error('Nepavyko gauti vartotojo lygų:', error)
        setManoLygos([])
        setPasirinktaLyga('')
      })
  }, [vartotojas, galiMatytiLygas])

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
    await atsijungti()
    setManoLygos([])
    setPasirinktaLyga('')
    setBausmes({ blokas: null, ispejimai: [] })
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
              {galiMatytiLygas && (
                <>
                  <Button
                    color="inherit"
                    component={Link}
                    to="/pokalbiai"
                  >
                    Pokalbiai
                  </Button>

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
                        onChange={e => {
                          const lygosId = Number(e.target.value)
                          setPasirinktaLyga(lygosId)
                          navigate(`/lygos/${lygosId}/komandos`)
                        }}
                      >
                        {manoLygos.map(lyga => (
                          <MenuItem key={lyga.id} value={lyga.id}>
                            {lyga.pavadinimas}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  <Button
                    color="inherit"
                    onClick={() => {
                      if (pasirinktaLyga !== '') {
                        navigate(`/lygos/${pasirinktaLyga}/komandos`)
                      } else {
                        navigate('/lygos')
                      }
                    }}
                  >
                    Lygos komandos
                  </Button>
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
                    Mainai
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

              {/* Martyno G. dalis: komandų ir žaidėjų reitingai (visiems prisijungusiems) */}
              <Button color="inherit" component={Link} to="/reitingai/komandos">
                Komandų reitingai
              </Button>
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
          <Route path="/lygos/:id/komandos" element={<LygosKomandosLangas />} />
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