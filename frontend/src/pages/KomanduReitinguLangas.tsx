import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Chip,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { useAuth } from '../AuthContext'
import { useLyga } from '../LygaContext'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'

type Lyga = {
  id: number
  pavadinimas: string
}

type KomandosReitingas = {
  vieta: number
  id: number
  pavadinimas: string
  savininkas: string | null
  mano: boolean
  virtualiuTaskuSuma: number
  paskutinioTuroTaskai: number | null
}

type Reitingai = {
  lygos: Lyga[]
  lygosId: number | null
  paskutinioTuroPradzia: string | null
  komandos: KomandosReitingas[]
}

function taskai(reiksme: number | null) {
  if (reiksme == null) return '—'
  return reiksme.toLocaleString('lt-LT', { maximumFractionDigits: 2 })
}

// Turo savaitė: pirmadienis–sekmadienis
function turoSavaite(pradzia: string) {
  const pabaiga = new Date(pradzia)
  pabaiga.setDate(pabaiga.getDate() + 6)
  return `${pradzia} – ${pabaiga.toISOString().slice(0, 10)}`
}

// «boundary» Komandų reitingų langas: PA „Peržiūrėti komandų reitingus“ (IS naudotojas)
export default function KomanduReitinguLangas() {
  const { vartotojas } = useAuth()
  const navigate = useNavigate()
  const { pasirinktaLyga, setPasirinktaLyga } = useLyga()
  const [reitingai, setReitingai] = useState<Reitingai | null>(null)
  const [klaida, setKlaida] = useState('')

  // Pakeitus lygą (bet kuriame dropdown) reitingai užklausiami iš naujo
  useEffect(() => {
    if (!vartotojas) return
    let atsaukta = false
    api
      .get<Reitingai>('/reitingai/komandos', {
        params: { lygosId: pasirinktaLyga || undefined },
      })
      .then((res) => {
        if (atsaukta) return
        setReitingai(res.data)
        setKlaida('')
      })
      .catch((e) => {
        if (!atsaukta) setKlaida(klaidosTekstas(e))
      })
    return () => {
      atsaukta = true
    }
  }, [vartotojas, pasirinktaLyga])

  if (!vartotojas) return <Typography>Prisijunkite.</Typography>

  return (
    <>
      <PuslapioAntraste
        pavadinimas="Komandų reitingai"
        aprasas="Komandos surikiuotos pagal virtualių taškų sumą"
        desine={
          reitingai &&
          reitingai.lygos.length > 0 && (
            <TextField
              select
              size="small"
              label="Lyga"
              value={String(pasirinktaLyga || reitingai.lygosId || '')}
              onChange={(e) => setPasirinktaLyga(Number(e.target.value))}
              sx={{ minWidth: 260 }}
            >
              {reitingai.lygos.map((l) => (
                <MenuItem key={l.id} value={String(l.id)}>
                  {l.pavadinimas}
                </MenuItem>
              ))}
            </TextField>
          )
        }
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}

      {reitingai && reitingai.lygos.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Nedalyvaujate nė vienoje lygoje
        </Alert>
      )}

      {reitingai && reitingai.lygos.length > 0 && (
        <>
          <Skydelis
            pavadinimas={
              reitingai.lygos.find((l) => l.id === (Number(pasirinktaLyga) || reitingai.lygosId))?.pavadinimas ??
              'Lyga'
            }
            meta={`Paskutinis turas: ${
              reitingai.paskutinioTuroPradzia ? turoSavaite(reitingai.paskutinioTuroPradzia) : 'dar nesužaistas'
            }`}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Vieta</TableCell>
                  <TableCell>Komanda</TableCell>
                  <TableCell>Savininkas</TableCell>
                  <TableCell align="right">Virtualių taškų suma</TableCell>
                  <TableCell align="right">Paskutinis turas</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reitingai.komandos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>Lygoje dar nėra komandų</TableCell>
                  </TableRow>
                )}
                {reitingai.komandos.map((k) => (
                  <TableRow
                    key={k.id}
                    hover
                    selected={k.mano}
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/komandos/${k.id}`)}
                  >
                    <TableCell>{k.vieta}</TableCell>
                    <TableCell sx={{ fontWeight: k.mano ? 'bold' : undefined }}>
                      {k.pavadinimas}
                      {k.mano && (
                        <>
                          <Chip label="Jūsų komanda" size="small" color="primary" sx={{ ml: 1 }} />
                          <Button
                            size="small"
                            variant="outlined"
                            sx={{ ml: 1 }}
                            onClick={(e) => {
                              e.stopPropagation() // kad nesuveiktų eilutės paspaudimas (/komandos/:id)
                              navigate(`/komandos/${k.id}/redagavimas`)
                            }}
                          >
                            Redaguoti
                          </Button>
                        </>
                      )}
                    </TableCell>
                    <TableCell>{k.savininkas ?? '—'}</TableCell>
                    <TableCell align="right">{taskai(k.virtualiuTaskuSuma)}</TableCell>
                    <TableCell align="right">{taskai(k.paskutinioTuroTaskai)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Skydelis>
        </>
      )}
    </>
  )
}