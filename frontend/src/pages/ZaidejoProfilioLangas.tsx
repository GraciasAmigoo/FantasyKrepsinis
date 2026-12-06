import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { PuslapioAntraste, Rodikliai, Rodiklis, Skydelis } from '../components/Isdestymas'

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
  const vieta = parametrai.get('vieta') // Komandos redagavimo formoje pasirinkta vieta komandoje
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
      await api.post(`/komandos/${komandosId}/zaidejai`, { zaidejasId: Number(id), vieta })
      navigate(`/komandos/${komandosId}/redagavimas`)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  if (!zaidejas) return klaida ? <Alert severity="error">{klaida}</Alert> : null

  // Realūs pelnyti taškai per rungtynes (virtualūs taškai skaičiuojami tik lygose pagal jų formulę)
  const rungtynes = zaidejas.statistika.length
  const pelnytuVidurkis =
    rungtynes === 0
      ? '—'
      : (zaidejas.statistika.reduce((suma, s) => suma + (s.taskai ?? 0), 0) / rungtynes).toLocaleString('lt-LT', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 2,
        })

  return (
    <>
      <PuslapioAntraste
        kelias={
          komandosId ? (
            <>
              <Link to={`/komandos/${komandosId}/redagavimas`}>Komandos redagavimas</Link>&nbsp; / &nbsp;Žaidėjo profilis
            </>
          ) : (
            'Žaidėjo profilis'
          )
        }
        pavadinimas={zaidejas.vardas}
        aprasas={`${tekstas(zaidejas.pozicija)} · ${zaidejas.realiKomanda}`}
        desine={
          <Rodikliai>
            <Rodiklis pavadinimas="Marškinėliai" reiksme={zaidejas.marskineliuNumeris != null ? `#${zaidejas.marskineliuNumeris}` : '—'} />
            <Rodiklis
              pavadinimas="Sveikatos būklė"
              reiksme={tekstas(zaidejas.sveikatosBukle)}
              taskas={zaidejas.sveikatosBukle === 'SVEIKAS' ? 'zalias' : 'pilkas'}
            />
            <Rodiklis pavadinimas="Vid. pelnyti taškai" reiksme={pelnytuVidurkis} />
            <Rodiklis pavadinimas="Rungtynės" reiksme={rungtynes} />
          </Rodikliai>
        }
      />
      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      {komandosId && (
        <Button variant="contained" size="large" onClick={prideti} sx={{ mb: 3 }}>
          Pridėti į komandą{vieta && ` · ${tekstas(vieta).toLowerCase()}`}
        </Button>
      )}

      <Skydelis pavadinimas="Rungtynių statistika" meta={`${rungtynes} rungtynės`}>
        {zaidejas.statistika.length === 0 ? (
          <Typography color="text.disabled" sx={{ px: 2.5, pb: 2 }}>
            Statistikos dar nėra
          </Typography>
        ) : (
          <Table>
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
      </Skydelis>
    </>
  )
}
