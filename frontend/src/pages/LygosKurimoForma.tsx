import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
} from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'
import { Koeficientai, NUMATYTIEJI, TaskuFormulesDialogas, arNumatytieji } from '../components/TaskuKoeficientai'

const schema = z.object({
  pavadinimas: z.string().trim().min(1, 'Įveskite pavadinimą'),
  maksimalusKomanduSkaicius: z.coerce.number().int('Turi būti sveikas skaičius').min(2, 'Bent 2 komandos'),
  tipas: z.enum(['PRIVATI', 'VIESA'], { message: 'Pasirinkite lygos tipą' }),
})
type Laukai = z.infer<typeof schema>

// PA „Sukurti lygą“ (administratorius)
export default function LygosKurimoForma() {
  const navigate = useNavigate()
  const [klaida, setKlaida] = useState('')
  // Martyno G. dalis: taškų formulė, nustatoma „Keisti taškų formulę“ lange (išsaugoma kartu su lyga)
  const [koeficientai, setKoeficientai] = useState<Koeficientai>(NUMATYTIEJI)
  const [formuleAtidaryta, setFormuleAtidaryta] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Laukai>({ resolver: zodResolver(schema) })

  async function sukurti(d: Laukai) {
    try {
      const res = await api.post('/admin/lygos', { ...d, koeficientai })
      navigate(`/lygos/${res.data}`) // atidaromas naujos lygos langas
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  return (
    <>
      <PuslapioAntraste
        kelias={
          <>
            <Link to="/administruojamos-lygos">Administruojamos lygos</Link>&nbsp; / &nbsp;Nauja lyga
          </>
        }
        pavadinimas="Nauja lyga"
        aprasas="Įveskite lygos pavadinimą, maksimalų komandų skaičių ir tipą"
      />
      <Skydelis sx={{ maxWidth: 560 }}>
        <Box component="form" onSubmit={handleSubmit(sukurti)} sx={{ p: 3 }}>
          {klaida && <Alert severity="error">{klaida}</Alert>}
          <TextField
            label="Lygos pavadinimas"
            fullWidth
            margin="normal"
            {...register('pavadinimas')}
            error={!!errors.pavadinimas}
            helperText={errors.pavadinimas?.message}
          />
          <TextField
            label="Maksimalus komandų skaičius"
            type="number"
            fullWidth
            margin="normal"
            {...register('maksimalusKomanduSkaicius')}
            error={!!errors.maksimalusKomanduSkaicius}
            helperText={errors.maksimalusKomanduSkaicius?.message}
          />
          <FormLabel sx={{ mt: 2, display: 'block' }}>Lygos tipas</FormLabel>
          <RadioGroup row>
            <FormControlLabel value="PRIVATI" control={<Radio {...register('tipas')} />} label="Privati" />
            <FormControlLabel value="VIESA" control={<Radio {...register('tipas')} />} label="Vieša" />
          </RadioGroup>
          {errors.tipas && <FormHelperText error>{errors.tipas.message}</FormHelperText>}
          <FormLabel sx={{ mt: 2, display: 'block' }}>
            Taškų skaičiavimo formulė: {arNumatytieji(koeficientai) ? 'numatytoji' : 'pakeista'}
          </FormLabel>
          <Button variant="outlined" sx={{ mt: 1, display: 'block' }} onClick={() => setFormuleAtidaryta(true)}>
            Keisti taškų formulę
          </Button>
          <TaskuFormulesDialogas
            atidarytas={formuleAtidaryta}
            koeficientai={koeficientai}
            onUzdaryti={() => setFormuleAtidaryta(false)}
            onIssaugoti={(k) => {
              setKoeficientai(k)
              setFormuleAtidaryta(false)
            }}
          />
          <Button type="submit" variant="contained" sx={{ mt: 2, mr: 1 }}>
            Sukurti lygą
          </Button>
          <Button color="inherit" sx={{ mt: 2 }} component={Link} to="/administruojamos-lygos">
            Atšaukti
          </Button>
        </Box>
      </Skydelis>
    </>
  )
}
