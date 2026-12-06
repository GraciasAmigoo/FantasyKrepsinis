import { useEffect } from 'react'
import { FieldErrors, UseFormRegister, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material'

// Martyno G. dalis: taškų skaičiavimo formulės koeficientų lentelė. Naudojama Taškų formulės lange
// ir lygos kūrimo formoje („Keisti taškų formulę“).

const MAZIAUSIAS = -100
const DIDZIAUSIAS = 100
const KLAIDA = `Neteisingas koeficientas: skaičius nuo ${MAZIAUSIAS} iki ${DIDZIAUSIAS}`

// Koeficientas: privalomas, skaičius (kablelis arba taškas, iki 2 skaitmenų po jo), ribose
const koeficientas = z
  .string()
  .trim()
  .regex(/^-?\d{1,3}([.,]\d{1,2})?$/, KLAIDA)
  .refine((s) => {
    const x = Number(s.replace(',', '.'))
    return x >= MAZIAUSIAS && x <= DIDZIAUSIAS
  }, KLAIDA)

export const koeficientuSchema = z.object({
  pelnytasTaskas: koeficientas,
  atkovotasKamuolys: koeficientas,
  rezultatyvusPerdavimas: koeficientas,
  perimtasKamuolys: koeficientas,
  blokas: koeficientas,
  klaida: koeficientas,
  prazanga: koeficientas,
})
export type KoeficientuLaukai = z.infer<typeof koeficientuSchema>
export type Koeficientai = Record<keyof KoeficientuLaukai, number>

// Numatytoji formulė (tokią gauna nauja lyga)
export const NUMATYTIEJI: Koeficientai = {
  pelnytasTaskas: 1,
  atkovotasKamuolys: 1,
  rezultatyvusPerdavimas: 1,
  perimtasKamuolys: 1,
  blokas: 1,
  klaida: -1,
  prazanga: -1,
}

// Rodikliai tokia tvarka, kaip prototipe
const RODIKLIAI: { laukas: keyof KoeficientuLaukai; pavadinimas: string }[] = [
  { laukas: 'pelnytasTaskas', pavadinimas: 'Pelnytas taškas' },
  { laukas: 'atkovotasKamuolys', pavadinimas: 'Atkovotas kamuolys' },
  { laukas: 'rezultatyvusPerdavimas', pavadinimas: 'Rezultatyvus perdavimas' },
  { laukas: 'perimtasKamuolys', pavadinimas: 'Perimtas kamuolys' },
  { laukas: 'blokas', pavadinimas: 'Blokas' },
  { laukas: 'klaida', pavadinimas: 'Klaida' },
  { laukas: 'prazanga', pavadinimas: 'Pražanga' },
]

export function laukuReiksmes(k: Koeficientai): KoeficientuLaukai {
  const r = {} as KoeficientuLaukai
  for (const { laukas } of RODIKLIAI) r[laukas] = String(k[laukas]).replace('.', ',')
  return r
}

export function skaiciai(d: KoeficientuLaukai): Koeficientai {
  const r = {} as Koeficientai
  for (const { laukas } of RODIKLIAI) r[laukas] = Number(d[laukas].replace(',', '.'))
  return r
}

export function arNumatytieji(k: Koeficientai) {
  return RODIKLIAI.every(({ laukas }) => k[laukas] === NUMATYTIEJI[laukas])
}

type LentelesSavybes = {
  register: UseFormRegister<KoeficientuLaukai>
  errors: FieldErrors<KoeficientuLaukai>
}

// 7 koeficientų lentelė (laukai priklauso tėvinei react-hook-form formai)
export function KoeficientuLentele({ register, errors }: LentelesSavybes) {
  return (
    <>
      {Object.keys(errors).length > 0 && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Neteisingi koeficientai
        </Alert>
      )}
      <Paper variant="outlined" sx={{ mt: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Statistikos rodiklis</TableCell>
              <TableCell>Virtualūs taškai už vienetą</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {RODIKLIAI.map(({ laukas, pavadinimas }) => (
              <TableRow key={laukas}>
                <TableCell>{pavadinimas}</TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    inputProps={{ inputMode: 'decimal', 'aria-label': pavadinimas }}
                    {...register(laukas)}
                    error={!!errors[laukas]}
                    helperText={errors[laukas]?.message}
                    sx={{ width: 220 }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </>
  )
}

type DialogoSavybes = {
  atidarytas: boolean
  koeficientai: Koeficientai
  onUzdaryti: () => void
  onIssaugoti: (k: Koeficientai) => void
}

// Taškų formulė kuriant lygą: lyga dar neišsaugota, todėl koeficientai grąžinami formai
// ir išsaugomi kartu su lyga
export function TaskuFormulesDialogas({ atidarytas, koeficientai, onUzdaryti, onIssaugoti }: DialogoSavybes) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<KoeficientuLaukai>({ resolver: zodResolver(koeficientuSchema) })

  // Atidarius rodomi esami (dar neišsaugoti) koeficientai
  useEffect(() => {
    if (atidarytas) reset(laukuReiksmes(koeficientai))
  }, [atidarytas, koeficientai, reset])

  return (
    <Dialog open={atidarytas} onClose={onUzdaryti} maxWidth="sm" fullWidth>
      <DialogTitle>Taškų skaičiavimo formulė</DialogTitle>
      <DialogContent>
        Kiekvienam statistikos rodikliui nustatomas koeficientas. Formulė bus išsaugota sukūrus lygą.
        <KoeficientuLentele register={register} errors={errors} />
      </DialogContent>
      <DialogActions>
        <Button onClick={() => reset(laukuReiksmes(NUMATYTIEJI))}>Numatytoji formulė</Button>
        <Button onClick={onUzdaryti}>Atšaukti</Button>
        <Button variant="contained" onClick={handleSubmit((d) => onIssaugoti(skaiciai(d)))}>
          Išsaugoti formulę
        </Button>
      </DialogActions>
    </Dialog>
  )
}
