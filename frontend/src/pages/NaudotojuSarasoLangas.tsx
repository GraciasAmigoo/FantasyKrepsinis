import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'

export type Naudotojas = {
  id: number
  vardas: string
  pavarde: string
  prisijungimoVardas: string
  elPastas: string
  role: string
  lygaId: number | null
  lyga: string | null
}

// Naudotojų sąrašo langas (administratorius). Iš čia atidaroma Rolių priskyrimo forma.
export default function NaudotojuSarasoLangas() {
  const [naudotojai, setNaudotojai] = useState<Naudotojas[]>([])
  const [role, setRole] = useState('')
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    api
      .get('/admin/naudotojai')
      .then((res) => setNaudotojai(res.data))
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }, [])

  const rodomi = naudotojai.filter((n) => !role || n.role === role)

  return (
    <>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Naudotojai
      </Typography>
      {klaida && <Alert severity="error">{klaida}</Alert>}
      <TextField
        select
        label="Rolė"
        size="small"
        value={role}
        onChange={(e) => setRole(e.target.value)}
        sx={{ minWidth: 250 }}
      >
        <MenuItem value="">Visos rolės</MenuItem>
        <MenuItem value="IS_NAUDOTOJAS">IS naudotojas</MenuItem>
        <MenuItem value="LYGOS_ADMINISTRATORIUS">Lygos administratorius</MenuItem>
        <MenuItem value="ADMINISTRATORIUS">Administratorius</MenuItem>
      </TextField>
      <Table size="small" sx={{ mt: 2 }}>
        <TableHead>
          <TableRow>
            <TableCell>Naudotojas</TableCell>
            <TableCell>El. paštas</TableCell>
            <TableCell>Rolė</TableCell>
            <TableCell>Lyga</TableCell>
            <TableCell>Veiksmai</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rodomi.map((n) => (
            <TableRow key={n.id}>
              <TableCell>
                {n.vardas} {n.pavarde} ({n.prisijungimoVardas})
              </TableCell>
              <TableCell>{n.elPastas}</TableCell>
              <TableCell>{tekstas(n.role)}</TableCell>
              <TableCell>{n.lyga ?? '—'}</TableCell>
              <TableCell>
                <Button size="small" component={Link} to={`/naudotojai/${n.id}/role`}>
                  Rolė
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}
