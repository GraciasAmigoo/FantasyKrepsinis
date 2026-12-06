
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Box,
  Button,
  Chip,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material'
import { api } from '../api'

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
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
          mb: 3,
        }}
      >
              {!kraunama && !klaida && (
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Chip label={`Aktyvūs pokalbiai: ${aktyvuPokalbiu}`} />
          <Chip
            color={neperskaitytuViso > 0 ? 'error' : 'default'}
            label={
              neperskaitytuViso > 0
                ? `Neperskaitytos žinutės: ${neperskaitytuViso}`
                : 'Neperskaitytų žinučių nėra'
            }
          />
        </Box>
      )}
        <Typography variant="h5">
          Mano pokalbiai
        </Typography>

        <Button
          variant="contained"
          component={Link}
          to="/pokalbiai/naujas"
        >
          Naujas pokalbis
        </Button>
      </Box>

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
        <List>
          {pokalbiai.map((pokalbis) => (
            <ListItemButton
              key={pokalbis.id}
              divider
              component={Link}
              to={`/pokalbiai/${pokalbis.id}`}
            >
                            <ListItemText
                primary={pokalbis.pavadinimas}
                secondary={pokalbis.paskutineZinute}
                primaryTypographyProps={{
                  fontWeight: pokalbis.neperskaitytos > 0 ? 'bold' : 'normal',
                }}
              />
              {pokalbis.neperskaitytos > 0 && (
                <Badge badgeContent={pokalbis.neperskaitytos} color="error" sx={{ mr: 2 }} />
              )}
            </ListItemButton>
          ))}
        </List>
      )}
    </Box>
  )
}
