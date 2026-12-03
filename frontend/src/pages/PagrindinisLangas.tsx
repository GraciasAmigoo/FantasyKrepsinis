import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, Button, List, ListItemButton, ListItemText, Typography } from '@mui/material'
import { api, tekstas } from '../api'
import { useAuth } from '../AuthContext'

type Lyga = {
  id: number
  pavadinimas: string
  tipas: string
  maksimalusKomanduSkaicius: number
  sukurimoData: string
}

// PAVYZDYS: kaip lange gauti duomenis iš backend (GET /api/lygos)
export default function PagrindinisLangas() {
  const { vartotojas } = useAuth()
  const [lygos, setLygos] = useState<Lyga[]>([])

  useEffect(() => {
    if (vartotojas) {
      api.get('/lygos').then((res) => setLygos(res.data))
    }
  }, [vartotojas])

  if (!vartotojas) {
    return <Typography>Sveiki! Prisijunkite arba užsiregistruokite.</Typography>
  }

  const administratorius = vartotojas.role === 'ADMINISTRATORIUS'
  const lygosAdministratorius = vartotojas.role === 'LYGOS_ADMINISTRATORIUS'

  return (
    <>
      <Typography variant="h5">Sveiki, {vartotojas.vardas}!</Typography>
      <Typography color="text.secondary">Rolė: {tekstas(vartotojas.role)}</Typography>

      {/* Mygtukai pagal rolę */}
      <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {administratorius && (
          <Button variant="contained" component={Link} to="/lygos/nauja">
            Sukurti lygą
          </Button>
        )}
        {(administratorius || lygosAdministratorius) && (
          <Button variant="outlined" component={Link} to="/administruojamos-lygos">
            Administruojamos lygos
          </Button>
        )}
        {administratorius && (
          <Button variant="outlined" component={Link} to="/naudotojai">
            Naudotojai
          </Button>
        )}
      </Box>

      <Typography variant="h6" sx={{ mt: 3 }}>
        Lygos
      </Typography>
      <List>
        {lygos.map((l) => (
          <ListItemButton key={l.id} divider component={Link} to={`/lygos/${l.id}`}>
            <ListItemText
              primary={l.pavadinimas}
              secondary={`${tekstas(l.tipas)}, iki ${l.maksimalusKomanduSkaicius} komandų`}
            />
          </ListItemButton>
        ))}
      </List>
    </>
  )
}
