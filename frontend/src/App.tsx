import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { AppBar, Toolbar, Typography, Button, Container } from '@mui/material'
import { useAuth } from './AuthContext'
import PagrindinisLangas from './pages/PagrindinisLangas'
import PrisijungimoForma from './pages/PrisijungimoForma'
import RegistracijosForma from './pages/RegistracijosForma'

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
              <Typography sx={{ mr: 2 }}>{vartotojas.prisijungimoVardas}</Typography>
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
        </Routes>
      </Container>
    </>
  )
}
