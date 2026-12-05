
import { useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
  Box
} from '@mui/material'
import { api, klaidosTekstas } from '../api'

type Props = {
  naudotojas: { id: number; vardas: string; pavarde: string }
  tipas: 'ISPEJIMAS' | 'BLOKAVIMAS'
  onClose: () => void
  onSekme: () => void
}

export default function BlokavimoDialogas({
  naudotojas,
  tipas,
  onClose,
  onSekme
}: Props) {
  const [pranesimas, setPranesimas] = useState('')
  const [trukme, setTrukme] = useState('1')
  const [neterminuotai, setNeterminuotai] = useState(false)
  const [klaida, setKlaida] = useState('')
  const [siunciama, setSiunciama] = useState(false)

  const blokavimas = tipas === 'BLOKAVIMAS'

  async function patvirtinti() {
    setKlaida('')

    if (!pranesimas.trim()) {
      setKlaida('Įveskite pranešimą naudotojui.')
      return
    }

    if (blokavimas && !neterminuotai && !(Number(trukme) > 0)) {
      setKlaida('Įveskite teisingą blokavimo trukmę dienomis.')
      return
    }

    setSiunciama(true)

    try {
      await api.post('/bausmes', {
        vartotojasId: naudotojas.id,
        tipas,
        pranesimas: pranesimas.trim(),
        trukme: blokavimas && !neterminuotai ? Number(trukme) : null,
        vienetas: 'DIENOS',
        neterminuotai: blokavimas && neterminuotai
      })

      onSekme()
    } catch (e: any) {
      setKlaida(e?.response?.data?.message ?? klaidosTekstas(e))
      setSiunciama(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {blokavimas ? 'Blokuoti' : 'Įspėti'}: {naudotojas.vardas} {naudotojas.pavarde}
      </DialogTitle>

      <DialogContent>
        {klaida && <Alert severity="error" sx={{ mb: 2 }}>{klaida}</Alert>}

        <TextField
          label="Pranešimas naudotojui"
          helperText="Naudotojas matys šį pranešimą prisijungęs"
          value={pranesimas}
          onChange={e => setPranesimas(e.target.value)}
          multiline
          minRows={4}
          fullWidth
          autoFocus
          sx={{ mt: 1 }}
          inputProps={{ maxLength: 2000 }}
        />

        {blokavimas && (
          <Box sx={{ mt: 2 }}>
            <TextField
              label="Blokavimo trukmė (dienomis)"
              type="number"
              value={trukme}
              onChange={e => setTrukme(e.target.value)}
              disabled={neterminuotai}
              inputProps={{ min: 1, step: 1 }}
              fullWidth
            />

            <FormControlLabel
              sx={{ mt: 1 }}
              control={
                <Checkbox
                  checked={neterminuotai}
                  onChange={e => setNeterminuotai(e.target.checked)}
                />
              }
              label="Blokuoti neterminuotai"
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Atšaukti
        </Button>

        <Button
          variant="contained"
          color={blokavimas ? 'error' : 'primary'}
          disabled={siunciama}
          onClick={patvirtinti}
        >
          {blokavimas ? 'Blokuoti' : 'Išsiųsti įspėjimą'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
