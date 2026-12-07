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
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'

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

  const role = paprastasVartotojas ? 'Vartotojas' : tekstas(vartotojas.role)

  return (
    <>
      {/* Paprastam naudotojui ir lygos administratoriui – trumpas pasisveikinimas virš įterpto lango */}
      {!administratorius && (
        <Typography variant="body2" color="text.disabled" sx={{ mb: 1 }}>
          Sveiki, {vartotojas.vardas}! · Rolė: {role}
        </Typography>
      )}

      {administratorius && (
        <>
          <PuslapioAntraste
            kelias={`Rolė: ${role}`}
            pavadinimas={`Sveiki, ${vartotojas.vardas}!`}
            aprasas="Sistemos administravimas: lygos ir naudotojai"
            desine={
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button variant="contained" component={Link} to="/lygos/nauja">
                  Sukurti lygą
                </Button>
                <Button variant="outlined" color="secondary" component={Link} to="/administruojamos-lygos">
                  Administruojamos lygos
                </Button>
                <Button variant="outlined" color="secondary" component={Link} to="/naudotojai">
                  Naudotojai
                </Button>
              </Box>
            }
          />

          {klaida && <Alert severity="error" sx={{ mb: 2 }}>{klaida}</Alert>}

          <Skydelis pavadinimas="Visos lygos" meta={`${lygos.length} lygos`}>
            {!klaida && lygos.length === 0 && (
              <Typography color="text.disabled" sx={{ px: 2.5, pb: 2 }}>
                Lygų dar nėra.
              </Typography>
            )}

            <List disablePadding sx={{ borderTop: 1, borderColor: 'divider' }}>
              {lygos.map(l => (
                <ListItemButton
                  key={l.id}
                  divider
                  component={Link}
                  to={`/lygos/${l.id}`}
                  sx={{ px: 2.5 }}
                >
                  <ListItemText
                    primary={l.pavadinimas}
                    secondary={`${tekstas(l.tipas)}, iki ${l.maksimalusKomanduSkaicius} komandų`}
                  />
                </ListItemButton>
              ))}
            </List>
          </Skydelis>
        </>
      )}

      {paprastasVartotojas && <KomanduReitinguLangas />}

      {lygosAdministratorius && <AdministruojamuLyguLangas />}
    </>
  )
}
