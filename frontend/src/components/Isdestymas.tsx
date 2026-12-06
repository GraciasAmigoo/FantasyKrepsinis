import { ReactNode } from 'react'
import { Box, Paper, SxProps, Theme, Typography } from '@mui/material'
import { antrastesSriftas, spalvos } from '../theme'

// Bendri išdėstymo elementai: puslapio antraštė, rodikliai, skydelis, pozicijos žymė

// Puslapio antraštė: kelias virš pavadinimo, pavadinimas, aprašas, dešinėje – rodikliai arba mygtukai
export function PuslapioAntraste(props: {
  kelias?: ReactNode
  pavadinimas: ReactNode
  aprasas?: ReactNode
  desine?: ReactNode
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 3,
        pb: 2.5,
        mb: 3,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box>
        {props.kelias && (
          <Typography variant="body2" color="text.disabled" sx={{ mb: 0.75, '& a': { color: 'text.disabled', fontWeight: 400 } }}>
            {props.kelias}
          </Typography>
        )}
        <Typography variant="h4" component="h1">
          {props.pavadinimas}
        </Typography>
        {props.aprasas && (
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {props.aprasas}
          </Typography>
        )}
      </Box>
      {props.desine}
    </Box>
  )
}

// Rodiklių eilutė antraštės dešinėje (pvz. „Žaidėjai 4 / 12“)
export function Rodikliai({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'flex', flexWrap: 'wrap', rowGap: 2 }}>{children}</Box>
}

// tekstinis – žodinė reikšmė (pvz. „Atidarytas“), rodoma mažesniu šriftu nei skaičius
export function Rodiklis(props: {
  pavadinimas: string
  reiksme: ReactNode
  is?: ReactNode
  taskas?: 'zalias' | 'pilkas'
  tekstinis?: boolean
}) {
  const mazas = props.tekstinis || props.taskas !== undefined
  return (
    <Box sx={{ px: 2.75, borderLeft: 1, borderColor: 'divider', '&:first-of-type': { borderLeft: 0 } }}>
      <Typography variant="overline" component="div" color="text.disabled">
        {props.pavadinimas}
      </Typography>
      <Box sx={{ fontFamily: antrastesSriftas, fontWeight: 600, fontSize: mazas ? 20 : 26, lineHeight: 1.2, mt: mazas ? 0.75 : 0.25 }}>
        {props.taskas && (
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: '50%',
              mr: 1,
              verticalAlign: 3,
              bgcolor: props.taskas === 'zalias' ? 'success.main' : 'text.disabled',
            }}
          />
        )}
        {props.reiksme}
        {props.is !== undefined && (
          <Box component="small" sx={{ fontSize: 16, fontWeight: 500, color: 'text.disabled' }}>
            {' '}
            / {props.is}
          </Box>
        )}
      </Box>
    </Box>
  )
}

// Skydelis: balta kortelė su antrašte (pavadinimas kairėje, papildoma informacija dešinėje)
export function Skydelis(props: { pavadinimas?: ReactNode; meta?: ReactNode; children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Paper sx={{ overflow: 'hidden', ...props.sx } as SxProps<Theme>}>
      {props.pavadinimas && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2, px: 2.5, pt: 2, pb: 1.5 }}>
          <Typography variant="h6" component="h2">
            {props.pavadinimas}
          </Typography>
          {props.meta && (
            <Typography variant="body2" color="text.disabled" component="div">
              {props.meta}
            </Typography>
          )}
        </Box>
      )}
      {props.children}
    </Paper>
  )
}

// Pilka eilutė lentelėje, skirianti grupes (pvz. „Starto penketas 1 / 5“)
export const grupesEilute = {
  backgroundColor: spalvos.antrastesFonas,
  fontSize: 11.5,
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: spalvos.rasalas2,
  py: 0.9,
  borderBottom: `1px solid ${spalvos.linija}`,
} as const

const TRUMPINIAI: Record<string, string> = {
  IZAIDEJAS: 'ĮŽ',
  ATAKUOJANTIS_GYNEJAS: 'AG',
  LENGVASIS_KRASTO_PUOLEJAS: 'LKP',
  SUNKUSIS_KRASTO_PUOLEJAS: 'SKP',
  VIDURIO_PUOLEJAS: 'VP',
}

// Trumpa pozicijos žymė (ĮŽ, AG, LKP, SKP, VP)
export function PozicijosZyme({ pozicija }: { pozicija: string }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        minWidth: 38,
        textAlign: 'center',
        fontFamily: antrastesSriftas,
        fontWeight: 600,
        fontSize: 13,
        lineHeight: 1,
        letterSpacing: '0.04em',
        px: 0.75,
        py: 0.6,
        borderRadius: 1,
        bgcolor: spalvos.linija2,
        color: 'text.secondary',
      }}
    >
      {TRUMPINIAI[pozicija] ?? pozicija}
    </Box>
  )
}

// Skaičius su vienu skaitmeniu po kablelio (18,5); nėra – brūkšnys
export function skaicius(x: number | null | undefined) {
  return x == null ? '—' : x.toLocaleString('lt-LT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
