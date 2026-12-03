import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'

type Statistika = {
  data: string
  taskai: number
  atkovotiKamuoliai: number
  rezultatyvusPerdavimai: number
  perimtiKamuoliai: number
  klaidos: number
  blokai: number
  prazangos: number
}
type Profilis = {
  id: number
  vardas: string
  pozicija: string
  realiKomanda: string
  marskineliuNumeris: number | null
  sveikatosBukle: string
  vidurkis: number | null
  statistika: Statistika[]
}

// Žaidėjo profilio langas. Jei atidarytas iš Komandos redagavimo formos (?komanda=ID), galima pridėti į komandą.
export default function ZaidejoProfilioLangas() {
  const { id } = useParams()
  const [parametrai] = useSearchParams()
  const komandosId = parametrai.get('komanda')
  const navigate = useNavigate()
  const [zaidejas, setZaidejas] = useState<Profilis | null>(null)
  const [klaida, setKlaida] = useState('')

  useEffect(() => {
    api
      .get(`/zaidejai/${id}`)
      .then((res) => setZaidejas(res.data))
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }, [id])

  async function prideti() {
    try {
      await api.post(`/komandos/${komandosId}/zaidejai`, { zaidejasId: Number(id) })
      navigate(`/komandos/${komandosId}/redagavimas`)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  if (!zaidejas) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  return (
    <>
      <Typography variant="h5">{zaidejas.vardas}</Typography>
      <Typography sx={{ mt: 1 }}>
        Pozicija: {tekstas(zaidejas.pozicija)} · Reali komanda: {zaidejas.realiKomanda} · Marškinėlių numeris:{' '}
        {zaidejas.marskineliuNumeris ?? '—'} · Sveikatos būklė: {tekstas(zaidejas.sveikatosBukle)}
      </Typography>
      <Typography>
        Vid. virtualūs taškai: {zaidejas.vidurkis ?? '—'} · Sužaista rungtynių: {zaidejas.statistika.length}
      </Typography>
      {klaida && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {klaida}
        </Alert>
      )}
      {komandosId && (
        <Button variant="contained" onClick={prideti} sx={{ mt: 2 }}>
          Pridėti į komandą
        </Button>
      )}

      <Typography variant="h6" sx={{ mt: 3 }}>
        Rungtynių statistika
      </Typography>
      {zaidejas.statistika.length === 0 ? (
        <Typography>Statistikos dar nėra</Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Data</TableCell>
              <TableCell>Taškai</TableCell>
              <TableCell>Atk. kamuoliai</TableCell>
              <TableCell>Rez. perdavimai</TableCell>
              <TableCell>Perimti</TableCell>
              <TableCell>Klaidos</TableCell>
              <TableCell>Blokai</TableCell>
              <TableCell>Pražangos</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {zaidejas.statistika.map((s, i) => (
              <TableRow key={i}>
                <TableCell>{s.data}</TableCell>
                <TableCell>{s.taskai}</TableCell>
                <TableCell>{s.atkovotiKamuoliai}</TableCell>
                <TableCell>{s.rezultatyvusPerdavimai}</TableCell>
                <TableCell>{s.perimtiKamuoliai}</TableCell>
                <TableCell>{s.klaidos}</TableCell>
                <TableCell>{s.blokai}</TableCell>
                <TableCell>{s.prazangos}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  )
}
