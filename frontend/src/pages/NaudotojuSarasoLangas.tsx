
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  MenuItem,
  Menu,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import BlokavimoDialogas from './BlokavimoDialogas'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'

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

export default function NaudotojuSarasoLangas() {
  const [naudotojai, setNaudotojai] = useState<Naudotojas[]>([])
  const [role, setRole] = useState('')
  const [klaida, setKlaida] = useState('')
  const [sekme, setSekme] = useState('')

  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [pasirinktas, setPasirinktas] = useState<Naudotojas | null>(null)
  const [tipas, setTipas] = useState<'ISPEJIMAS' | 'BLOKAVIMAS' | null>(null)

  function uzkrauti() {
    api
      .get('/admin/naudotojai')
      .then(res => {
        setNaudotojai(res.data)
        setKlaida('')
      })
      .catch(e => setKlaida(klaidosTekstas(e)))
  }

  useEffect(() => {
    uzkrauti()
  }, [])

  const rodomi = naudotojai.filter(n => !role || n.role === role)

  return (
    <>
      <PuslapioAntraste pavadinimas="Naudotojai" aprasas="Rolių priskyrimas ir naudotojų moderavimas" />

      {klaida && <Alert severity="error" sx={{ mb: 2 }}>{klaida}</Alert>}

      {sekme && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSekme('')}>
          {sekme}
        </Alert>
      )}

      <Skydelis pavadinimas="Visi naudotojai" meta={`Rodoma ${rodomi.length} iš ${naudotojai.length}`}>
        <TextField
          select
          label="Rolė"
          size="small"
          value={role}
          onChange={e => setRole(e.target.value)}
          sx={{ minWidth: 250, mx: 2.5, mb: 2 }}
        >
          <MenuItem value="">Visos rolės</MenuItem>
          <MenuItem value="IS_NAUDOTOJAS">IS naudotojas</MenuItem>
          <MenuItem value="LYGOS_ADMINISTRATORIUS">Lygos administratorius</MenuItem>
          <MenuItem value="ADMINISTRATORIUS">Administratorius</MenuItem>
        </TextField>

        <Table>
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
            {rodomi.map(n => (
              <TableRow key={n.id}>
                <TableCell>
                  {n.vardas} {n.pavarde} ({n.prisijungimoVardas})
                </TableCell>
                <TableCell>{n.elPastas}</TableCell>
                <TableCell>{tekstas(n.role)}</TableCell>
                <TableCell>{n.lyga ?? '—'}</TableCell>

                <TableCell>
                  <Button
                    size="small"
                    component={Link}
                    to={`/naudotojai/${n.id}/role`}
                  >
                    Rolė
                  </Button>

                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    disabled={n.role === 'ADMINISTRATORIUS'}
                    onClick={e => {
                      setAnchor(e.currentTarget)
                      setPasirinktas(n)
                    }}
                    sx={{ ml: 1 }}
                  >
                    Blokuoti
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {rodomi.length === 0 && !klaida && (
          <Typography sx={{ px: 2.5, py: 2 }} color="text.disabled">
            Naudotojų nėra.
          </Typography>
        )}
      </Skydelis>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => {
          setAnchor(null)
          setPasirinktas(null)
        }}
      >
        <MenuItem onClick={() => {
          setTipas('ISPEJIMAS')
          setAnchor(null)
        }}>
          Tik įspėti
        </MenuItem>

        <MenuItem onClick={() => {
          setTipas('BLOKAVIMAS')
          setAnchor(null)
        }}>
          Blokuoti
        </MenuItem>
      </Menu>

      {pasirinktas && tipas && (
        <BlokavimoDialogas
          naudotojas={pasirinktas}
          tipas={tipas}
          onClose={() => {
            setTipas(null)
            setPasirinktas(null)
          }}
          onSekme={() => {
            setSekme(
              tipas === 'BLOKAVIMAS'
                ? `${pasirinktas.vardas} ${pasirinktas.pavarde} užblokuotas.`
                : `Įspėjimas išsiųstas: ${pasirinktas.vardas} ${pasirinktas.pavarde}.`
            )
            setTipas(null)
            setPasirinktas(null)
            uzkrauti()
          }}
        />
      )}
    </>
  )
}
