import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Box, Button, TextField } from '@mui/material'
import { api, klaidosTekstas, tekstas } from '../api'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'

const schema = z
  .object({
    pavadinimas: z.string().trim().min(1, 'Įveskite pavadinimą'),
    maksimalusKomanduSkaicius: z.coerce.number().int('Turi būti sveikas skaičius').min(2, 'Bent 2 komandos'),
    tipas: z.enum(['PRIVATI', 'VIESA']),
    keitimuBusena: z.enum(['ATIDARYTAS', 'UZDARYTAS']),
    saukimoPradzia: z.string(),
    saukimoPabaiga: z.string(),
    saukimoLaikoLimitas: z.string().regex(/^\d*$/, 'Įveskite sekundžių skaičių'),
    saukimoTipas: z.enum(['GYVATELE', 'ATSITIKTINIS']),
  })
  .refine((d) => !d.saukimoPradzia || !d.saukimoPabaiga || d.saukimoPabaiga >= d.saukimoPradzia, {
    message: 'Pabaiga negali būti ankstesnė už pradžią',
    path: ['saukimoPabaiga'],
  })
type Laukai = z.infer<typeof schema>

// PA „Redaguoti lygą“ (administratorius arba tos lygos administratorius)
export default function LygosRedagavimoLangas() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [klaida, setKlaida] = useState('')
  const [saukimoBusena, setSaukimoBusena] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Laukai>({ resolver: zodResolver(schema) })

  // Užpildom formą dabartiniais lygos duomenimis
  useEffect(() => {
    api
      .get(`/lygos/${id}/redagavimas`)
      .then((res) => {
        const l = res.data
        setSaukimoBusena(l.saukimoBusena)
        reset({
          ...l,
          saukimoPradzia: l.saukimoPradzia ?? '',
          saukimoPabaiga: l.saukimoPabaiga ?? '',
          saukimoLaikoLimitas: l.saukimoLaikoLimitas?.toString() ?? '',
        })
      })
      .catch((e) => setKlaida(klaidosTekstas(e)))
  }, [id, reset])

  async function issaugoti(d: Laukai) {
    try {
      await api.put(`/lygos/${id}`, {
        ...d,
        saukimoPradzia: d.saukimoPradzia || null,
        saukimoPabaiga: d.saukimoPabaiga || null,
        saukimoLaikoLimitas: d.saukimoLaikoLimitas ? Number(d.saukimoLaikoLimitas) : null,
      })
      navigate(`/lygos/${id}`)
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    }
  }

  // shrink: true – kad užrašas neužliptų ant iš serverio užpildytos reikšmės
  const laukas = { fullWidth: true, margin: 'normal' as const, InputLabelProps: { shrink: true } }

  return (
    <>
      <PuslapioAntraste
        kelias={
          <>
            <Link to="/administruojamos-lygos">Administruojamos lygos</Link>&nbsp; / &nbsp;
            <Link to={`/lygos/${id}`}>Lyga</Link>&nbsp; / &nbsp;Redagavimas
          </>
        }
        pavadinimas="Lygos redagavimas"
        aprasas={`Lygos nustatymai ir šaukimo parametrai · šaukimo būsena: ${tekstas(saukimoBusena).toLowerCase()}`}
      />
      <Skydelis sx={{ maxWidth: 760 }}>
        <Box component="form" onSubmit={handleSubmit(issaugoti)} sx={{ p: 3 }}>
          {klaida && <Alert severity="error">{klaida}</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2 }}>
            <TextField
              label="Pavadinimas"
              {...laukas}
              {...register('pavadinimas')}
              error={!!errors.pavadinimas}
              helperText={errors.pavadinimas?.message}
            />
            <TextField
              label="Maksimalus komandų skaičius"
              type="number"
              {...laukas}
              {...register('maksimalusKomanduSkaicius')}
              error={!!errors.maksimalusKomanduSkaicius}
              helperText={errors.maksimalusKomanduSkaicius?.message}
            />
            <TextField label="Tipas" select SelectProps={{ native: true }} {...laukas} {...register('tipas')}>
              <option value="PRIVATI">Privati</option>
              <option value="VIESA">Vieša</option>
            </TextField>
            <TextField
              label="Žaidėjų keitimų langas"
              select
              SelectProps={{ native: true }}
              {...laukas}
              {...register('keitimuBusena')}
            >
              <option value="ATIDARYTAS">Atidarytas</option>
              <option value="UZDARYTAS">Uždarytas</option>
            </TextField>
            <TextField label="Šaukimo pradžia" type="date" {...laukas} {...register('saukimoPradzia')} />
            <TextField
              label="Šaukimo pabaiga"
              type="date"
              {...laukas}
              {...register('saukimoPabaiga')}
              error={!!errors.saukimoPabaiga}
              helperText={errors.saukimoPabaiga?.message}
            />
            <TextField
              label="Šaukimo laiko limitas (s)"
              type="number"
              {...laukas}
              {...register('saukimoLaikoLimitas')}
              error={!!errors.saukimoLaikoLimitas}
              helperText={errors.saukimoLaikoLimitas?.message}
            />
            <TextField label="Šaukimo tipas" select SelectProps={{ native: true }} {...laukas} {...register('saukimoTipas')}>
              <option value="GYVATELE">Gyvatėlė</option>
              <option value="ATSITIKTINIS">Atsitiktinis</option>
            </TextField>
          </Box>
          <Button type="submit" variant="contained" sx={{ mt: 2, mr: 1 }}>
            Išsaugoti pakeitimus
          </Button>
          {/* Martyno G. dalis: Taškų formulės langas */}
          <Button variant="outlined" sx={{ mt: 2, mr: 1 }} component={Link} to={`/lygos/${id}/formule`}>
            Keisti taškų formulę
          </Button>
          <Button color="inherit" sx={{ mt: 2 }} component={Link} to="/administruojamos-lygos">
            Atšaukti
          </Button>
        </Box>
      </Skydelis>
    </>
  )
}
