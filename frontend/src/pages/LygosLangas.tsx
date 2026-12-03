import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { useAuth } from '../AuthContext'

type Lyga = {
  id: number
  pavadinimas: string
  tipas: string
  maksimalusKomanduSkaicius: number
  keitimuBusena: string
  saukimoBusena: string
  sukurimoData: string
  komandos: {
    id: number
    pavadinimas: string
    virtualiuTaskuSuma: number | null
    vieta: number | null
    zaidejuSkaicius: number
  }[]
}

// Lygos langas: lygos informacija ir jos komandos (iš čia atidaroma Komandos redagavimo forma)
export default function LygosLangas() {
  const { id } = useParams()
  const { vartotojas } = useAuth()
  const [lyga, setLyga] = useState<Lyga | null>(null)
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    api
      .get(`/lygos/${id}`)
      .then((res) => setLyga(res.data))
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }, [id])

  if (klaida) return <Alert severity="error">{klaida}</Alert>
  if (!lyga) return null

  const galiRedaguoti = vartotojas?.role === 'ADMINISTRATORIUS' || vartotojas?.role === 'LYGOS_ADMINISTRATORIUS'

  return (
    <>
      <Typography variant="h5">{lyga.pavadinimas}</Typography>
      <Typography sx={{ mt: 1 }}>
        Tipas: {tekstas(lyga.tipas)} · Komandų: {lyga.komandos.length} / {lyga.maksimalusKomanduSkaicius} · Keitimų
        langas: {tekstas(lyga.keitimuBusena)} · Šaukimas: {tekstas(lyga.saukimoBusena)} · Sukurta: {lyga.sukurimoData}
      </Typography>
      {galiRedaguoti && (
        <Button variant="outlined" component={Link} to={`/lygos/${lyga.id}/redagavimas`} sx={{ mt: 2 }}>
          Redaguoti lygą
        </Button>
      )}

      <Typography variant="h6" sx={{ mt: 3 }}>
        Komandos
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Vieta</TableCell>
            <TableCell>Komanda</TableCell>
            <TableCell>Žaidėjų</TableCell>
            <TableCell>Taškai</TableCell>
            <TableCell>Veiksmai</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {lyga.komandos.map((k) => (
            <TableRow key={k.id}>
              <TableCell>{k.vieta ?? '—'}</TableCell>
              <TableCell>{k.pavadinimas}</TableCell>
              <TableCell>{k.zaidejuSkaicius}</TableCell>
              <TableCell>{k.virtualiuTaskuSuma ?? 0}</TableCell>
              <TableCell>
                <Button size="small" component={Link} to={`/komandos/${k.id}/redagavimas`}>
                  Redaguoti sudėtį
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {lyga.komandos.length === 0 && <Typography sx={{ mt: 2 }}>Lygoje dar nėra komandų.</Typography>}
    </>
  )
}
