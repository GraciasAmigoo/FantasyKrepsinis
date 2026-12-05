import { Alert, AlertTitle, Paper, Typography } from '@mui/material'

type Props = {
  blokas: { pranesimas: string; pabaiga: string | null; liekaMinuciu: number | null; neterminuotai: boolean }
}

function liko(min: number | null) {
  if (min == null || min < 0) return ''
  const d = Math.floor(min / 1440)
  const v = Math.floor((min % 1440) / 60)
  const m = min % 60
  const dalys = []
  if (d > 0) dalys.push(`${d} d.`)
  if (v > 0) dalys.push(`${v} val.`)
  if (d === 0) dalys.push(`${m} min.`)
  return dalys.join(' ')
}

export default function BlokavimoPuslapis({ blokas }: Props) {
  return (
    <Paper sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
      <Alert severity="error">
        <AlertTitle>Jūsų paskyra užblokuota</AlertTitle>
        {blokas.neterminuotai
          ? 'Blokavimo trukmė: neterminuotai.'
          : `Blokavimas galioja iki ${blokas.pabaiga} (liko ${liko(blokas.liekaMinuciu)}).`}
      </Alert>

      <Typography variant="subtitle2" sx={{ mt: 3 }}>Administratoriaus pranešimas:</Typography>
      <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{blokas.pranesimas}</Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
        Kol blokavimas galioja, galite tik atsijungti.
      </Typography>
    </Paper>
  )
}