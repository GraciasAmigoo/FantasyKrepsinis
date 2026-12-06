import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'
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
      <PuslapioAntraste
        pavadinimas="Administruojamos lygos"
        aprasas={
          vartotojas?.role === 'ADMINISTRATORIUS'
            ? 'Visos sistemos lygos: kūrimas ir nustatymų redagavimas'
            : 'Jūsų administruojama lyga'
        }
        desine={
          vartotojas?.role === 'ADMINISTRATORIUS' && (
            <Button variant="contained" component={Link} to="/lygos/nauja">
              + Sukurti lygą
            </Button>
          )
        }
      />
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      <Skydelis pavadinimas="Lygos" meta={`${lygos.length} lygos`}>
        <Table>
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
        {lygos.length === 0 && !klaida && (
          <Typography color="text.disabled" sx={{ px: 2.5, py: 2 }}>
            Administruojamų lygų nėra.
          </Typography>
        )}
      </Skydelis>
    </>
  )
}
