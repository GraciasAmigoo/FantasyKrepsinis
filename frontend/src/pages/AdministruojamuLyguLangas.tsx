import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'

type AdministruojamaLyga = {
  id: number
  pavadinimas: string
  tipas: string
  komanduSkaicius: number
  maksimalusKomanduSkaicius: number
  keitimuBusena: string
  saukimoBusena: string
  sukurimoData: string
}

// Administratorius mato visas lygas, lygos administratorius – savo lygą
export default function AdministruojamuLyguLangas() {
  const { vartotojas } = useAuth()
  const [lygos, setLygos] = useState<AdministruojamaLyga[]>([])
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    api
      .get('/lygos/administruojamos')
      .then((res) => setLygos(res.data))
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }, [])

  return (
    <>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Administruojamos lygos
      </Typography>
      {vartotojas?.role === 'ADMINISTRATORIUS' && (
        <Button variant="contained" component={Link} to="/lygos/nauja" sx={{ mb: 2 }}>
          + Sukurti lygą
        </Button>
      )}
      {klaida && <Alert severity="error">{klaida}</Alert>}
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Lyga</TableCell>
            <TableCell>Tipas</TableCell>
            <TableCell>Komandos</TableCell>
            <TableCell>Keitimų langas</TableCell>
            <TableCell>Šaukimas</TableCell>
            <TableCell>Sukurta</TableCell>
            <TableCell>Veiksmai</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {lygos.map((l) => (
            <TableRow key={l.id}>
              <TableCell>
                <Link to={`/lygos/${l.id}`}>{l.pavadinimas}</Link>
              </TableCell>
              <TableCell>{tekstas(l.tipas)}</TableCell>
              <TableCell>
                {l.komanduSkaicius} / {l.maksimalusKomanduSkaicius}
              </TableCell>
              <TableCell>{tekstas(l.keitimuBusena)}</TableCell>
              <TableCell>{tekstas(l.saukimoBusena)}</TableCell>
              <TableCell>{l.sukurimoData}</TableCell>
              <TableCell>
                <Button size="small" component={Link} to={`/lygos/${l.id}/redagavimas`}>
                  Redaguoti
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {lygos.length === 0 && !klaida && <Typography sx={{ mt: 2 }}>Administruojamų lygų nėra.</Typography>}
    </>
  )
}
