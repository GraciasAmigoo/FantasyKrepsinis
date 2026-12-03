import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { AppBar, Toolbar, Typography, Button, Container } from '@mui/material'
import { useAuth } from './AuthContext'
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
import PokalbiuLangas from './pages/PokalbiuLangas'
import NaujoPokalbioLangas from './pages/NaujoPokalbioLangas'
import PokalbioLangas from './pages/PokalbioLangas'


export default function App() {
  const { vartotojas, atsijungti } = useAuth()
  const navigate = useNavigate()

  async function paspaustaAtsijungti() {
    await atsijungti()
    navigate('/')
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{ flexGrow: 1, color: 'inherit', textDecoration: 'none' }}
          >
            Fantasy krepšinis
          </Typography>
          {vartotojas ? (
            <>
              <Button
                color="inherit"
                component={Link}
                to="/pokalbiai"
              >
                Pokalbiai
              </Button>

              <Typography sx={{ mr: 2 }}>
                {vartotojas.prisijungimoVardas}
              </Typography>

              <Button color="inherit" onClick={paspaustaAtsijungti}>
                Atsijungti
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" component={Link} to="/prisijungimas">
                Prisijungti
              </Button>
              <Button color="inherit" component={Link} to="/registracija">
                Registruotis
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 4 }}>
        {/* Naujus langus pridėkite čia: <Route path="/..." element={<JusuLangas />} /> */}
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
          <Route path="/pokalbiai" element={<PokalbiuLangas />} />
          <Route  path="/pokalbiai/naujas"  element={<NaujoPokalbioLangas />}/>
          <Route path="/pokalbiai/:id" element={<PokalbioLangas />} />
        </Routes>
      </Container>
    </>
  )
}
