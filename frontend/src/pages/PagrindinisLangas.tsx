import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Box,
  Button,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  Alert
} from '@mui/material'
import { api, tekstas } from '../api'
import { useAuth } from '../AuthContext'
import PrisijungimoForma from './PrisijungimoForma'
import KomanduReitinguLangas from './KomanduReitinguLangas'
import AdministruojamuLyguLangas from './AdministruojamuLyguLangas'

type Lyga = {
  id: number
  pavadinimas: string
  tipas: string
  maksimalusKomanduSkaicius: number
  sukurimoData: string
}

export default function PagrindinisLangas() {
  const { vartotojas } = useAuth()
  const [lygos, setLygos] = useState<Lyga[]>([])
  const [klaida, setKlaida] = useState('')

  const administratorius = vartotojas?.role === 'ADMINISTRATORIUS'
  const lygosAdministratorius = vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'
  const paprastasVartotojas = vartotojas?.role === 'IS_NAUDOTOJAS'

  useEffect(() => {
    if (!vartotojas || vartotojas.role !== 'ADMINISTRATORIUS') {
      setLygos([])
      setKlaida('')
      return
    }

    api.get('/lygos')
      .then(res => {
        setLygos(res.data)
        setKlaida('')
      })
      .catch(() => {
        setKlaida('Nepavyko gauti lygų sąrašo.')
      })
  }, [vartotojas])

  if (!vartotojas) {
    return <PrisijungimoForma />
  }

  return (
    <>
      <Typography variant="h5">
        Sveiki, {vartotojas.vardas}!
      </Typography>

      <Typography color="text.secondary">
        Rolė: {paprastasVartotojas ? 'Vartotojas' : tekstas(vartotojas.role)}
      </Typography>

      {administratorius && (
        <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="contained" component={Link} to="/lygos/nauja">
            Sukurti lygą
          </Button>
          <Button variant="outlined" component={Link} to="/administruojamos-lygos">
            Administruojamos lygos
          </Button>
          <Button variant="outlined" component={Link} to="/naudotojai">
            Naudotojai
          </Button>
        </Box>
      )}

      {administratorius && (
        <>
          <Typography variant="h6" sx={{ mt: 3 }}>
            Visos lygos
          </Typography>

          {klaida && <Alert severity="error">{klaida}</Alert>}

          {!klaida && lygos.length === 0 && (
            <Typography sx={{ mt: 2 }}>
              Lygų dar nėra.
            </Typography>
          )}

          <List>
            {lygos.map(l => (
              <ListItemButton
                key={l.id}
                divider
                component={Link}
                to={`/lygos/${l.id}`}
              >
                <ListItemText
                  primary={l.pavadinimas}
                  secondary={`${tekstas(l.tipas)}, iki ${l.maksimalusKomanduSkaicius} komandų`}
                />
              </ListItemButton>
            ))}
          </List>
        </>
      )}

      {paprastasVartotojas && (
        <Box sx={{ mt: 3 }}>
          <KomanduReitinguLangas />
        </Box>
      )}

      {lygosAdministratorius && (
        <Box sx={{ mt: 3 }}>
          <AdministruojamuLyguLangas />
        </Box>
      )}
    </>
  )
}