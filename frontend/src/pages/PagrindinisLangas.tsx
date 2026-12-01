import { useEffect, useState } from 'react'
import { Typography, List, ListItem, ListItemText } from '@mui/material'
import { api } from '../api'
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

  return (
    <>
      <Typography variant="h5">Sveiki, {vartotojas.vardas}!</Typography>
      <Typography variant="h6" sx={{ mt: 3 }}>
        Lygos
      </Typography>
      <List>
        {lygos.map((l) => (
          <ListItem key={l.id} divider>
            <ListItemText
              primary={l.pavadinimas}
              secondary={`${l.tipas}, iki ${l.maksimalusKomanduSkaicius} komandų`}
            />
          </ListItem>
        ))}
      </List>
    </>
  )
}
