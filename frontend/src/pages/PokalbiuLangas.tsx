
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Box,
  Button,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material'
import { api } from '../api'
import { PuslapioAntraste, Rodikliai, Rodiklis, Skydelis } from '../components/Isdestymas'

type Pokalbis = {
  id: number
  pavadinimas: string
  paskutineZinute?: string
  paskutinesZinutesData?: string
  neperskaitytos: number
}

export default function PokalbiuLangas() {
  const [pokalbiai, setPokalbiai] = useState<Pokalbis[]>([])
  const [kraunama, setKraunama] = useState(true)
  const [klaida, setKlaida] = useState('')
  const aktyvuPokalbiu = pokalbiai.length
  const neperskaitytuViso = pokalbiai.reduce((s, p) => s + p.neperskaitytos, 0)

  useEffect(() => {
    api
      .get('/pokalbiai')
      .then((res) => {
        setPokalbiai(res.data)
      })
      .catch((err) => {
        console.error('Nepavyko gauti pokalbių:', err)
        setKlaida('Nepavyko užkrauti pokalbių.')
      })
      .finally(() => {
        setKraunama(false)
      })
  }, [])

  return (
    <Box>
      <PuslapioAntraste
        pavadinimas="Mano pokalbiai"
        aprasas="Žinutės su kitais lygų dalyviais"
        desine={
          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 3 }}>
            <Rodikliai>
              <Rodiklis pavadinimas="Aktyvūs pokalbiai" reiksme={aktyvuPokalbiu} />
              <Rodiklis pavadinimas="Neperskaitytos" reiksme={neperskaitytuViso} />
            </Rodikliai>
            <Button variant="contained" component={Link} to="/pokalbiai/naujas">
              Naujas pokalbis
            </Button>
          </Box>
        }
      />

      {kraunama && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {klaida && <Alert severity="error">{klaida}</Alert>}

      {!kraunama && !klaida && pokalbiai.length === 0 && (
        <Alert severity="info">
          Pokalbių nėra. Sukurkite naują pokalbį!
        </Alert>
      )}

      {!kraunama && !klaida && pokalbiai.length > 0 && (
        <Skydelis pavadinimas="Pokalbiai" meta={`${pokalbiai.length}`}>
          <List disablePadding sx={{ borderTop: 1, borderColor: 'divider' }}>
            {pokalbiai.map((pokalbis) => (
              <ListItemButton
                key={pokalbis.id}
                divider
                component={Link}
                to={`/pokalbiai/${pokalbis.id}`}
                sx={{ px: 2.5 }}
              >
                <ListItemText
                  primary={pokalbis.pavadinimas}
                  secondary={pokalbis.paskutineZinute}
                  primaryTypographyProps={{
                    fontWeight: pokalbis.neperskaitytos > 0 ? 'bold' : 'normal',
                  }}
                />
                {pokalbis.neperskaitytos > 0 && (
                  <Badge badgeContent={pokalbis.neperskaitytos} color="primary" sx={{ mr: 2 }} />
                )}
              </ListItemButton>
            ))}
          </List>
        </Skydelis>
      )}
    </Box>
  )
}
