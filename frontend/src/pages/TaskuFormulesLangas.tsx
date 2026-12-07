import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { api, klaidosTekstas } from '../api'
import { useAuth } from '../AuthContext'
import { PuslapioAntraste, Skydelis } from '../components/Isdestymas'
import {
  Koeficientai,
  KoeficientuLaukai,
  KoeficientuLentele,
  koeficientuSchema,
  laukuReiksmes,
  skaiciai,
} from '../components/TaskuKoeficientai'

type Formule = {
  lygosId: number
  lygosPavadinimas: string
  koeficientai: Koeficientai
  turasSuzaistas: boolean
}

// «boundary» Taškų formulės langas: PA „Nustatyti taškų skaičiavimo formulę“ (lygos administratorius
// arba administratorius). Atidaromas iš Lygos redagavimo lango, grįžtama į jį.
export default function TaskuFormulesLangas() {
  const { id } = useParams()
  const { vartotojas } = useAuth()
  const [formule, setFormule] = useState<Formule | null>(null)
  const [klaida, setKlaida] = useState('')
  const [pranesimas, setPranesimas] = useState('')
  const [laukiaPatvirtinimo, setLaukiaPatvirtinimo] = useState<KoeficientuLaukai | null>(null)
  const [saugoma, setSaugoma] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<KoeficientuLaukai>({ resolver: zodResolver(koeficientuSchema) })

  // Esami lygos koeficientai
  useEffect(() => {
    if (!vartotojas) return
    let atsaukta = false
    api
      .get<Formule>(`/lygos/${id}/formule`)
      .then((res) => {
        if (atsaukta) return
        setFormule(res.data)
        reset(laukuReiksmes(res.data.koeficientai))
      })
      .catch((e) => {
        if (!atsaukta) setKlaida(klaidosTekstas(e))
      })
    return () => {
      atsaukta = true
    }
  }, [id, vartotojas, reset])

  async function siusti(d: KoeficientuLaukai, patvirtinta: boolean) {
    setSaugoma(true)
    setKlaida('')
    setPranesimas('')
    try {
      const res = await api.put<Formule>(`/lygos/${id}/formule`, { koeficientai: skaiciai(d), patvirtinta })
      setFormule(res.data)
      reset(laukuReiksmes(res.data.koeficientai))
      setPranesimas('Formulė išsaugota, lygos komandų taškai perskaičiuoti')
    } catch (e) {
      setKlaida(klaidosTekstas(e))
    } finally {
      setSaugoma(false)
    }
  }

  // alt: lygoje jau sužaistas turas – pirmiau įspėjimas ir patvirtinimas
  function issaugoti(d: KoeficientuLaukai) {
    if (formule?.turasSuzaistas) setLaukiaPatvirtinimo(d)
    else siusti(d, false)
  }

  function patvirtinti() {
    const d = laukiaPatvirtinimo
    setLaukiaPatvirtinimo(null)
    if (d) siusti(d, true)
  }

  if (!vartotojas) return <Typography>Prisijunkite.</Typography>

  return (
    <Box component="form" onSubmit={handleSubmit(issaugoti)}>
      <PuslapioAntraste
        kelias={
          <>
            <Link to={`/lygos/${id}`}>{formule?.lygosPavadinimas ?? 'Lyga'}</Link>&nbsp; / &nbsp;
            <Link to={`/lygos/${id}/redagavimas`}>Redagavimas</Link>&nbsp; / &nbsp;Taškų formulė
          </>
        }
        pavadinimas="Taškų skaičiavimo formulė"
        aprasas="Kiekvienam statistikos rodikliui nustatomas koeficientas"
      />

      {klaida && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {klaida}
        </Alert>
      )}
      {pranesimas && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {pranesimas}
        </Alert>
      )}

      <Skydelis pavadinimas="Koeficientai" meta={formule?.lygosPavadinimas} sx={{ maxWidth: 640 }}>
        <Box sx={{ px: 2.5, pb: 2.5 }}>
          {formule && (
            <>
              <KoeficientuLentele register={register} errors={errors} />

              {formule.turasSuzaistas && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Lygoje jau sužaistas bent vienas turas, todėl išsaugojus formulę komandų taškai bus perskaičiuoti.
                </Alert>
              )}

              <Button type="submit" variant="contained" disabled={saugoma} sx={{ mt: 2, mr: 1 }}>
                Išsaugoti formulę
              </Button>
              <Button color="inherit" sx={{ mt: 2 }} component={Link} to={`/lygos/${id}/redagavimas`}>
                {pranesimas ? 'Grįžti į lygos redagavimą' : 'Atšaukti'}
              </Button>
            </>
          )}
        </Box>
      </Skydelis>

      <Dialog open={laukiaPatvirtinimo !== null} onClose={() => setLaukiaPatvirtinimo(null)}>
        <DialogTitle>Pakeisti formulę?</DialogTitle>
        <DialogContent>
          <Typography>
            Lygoje jau sužaistas bent vienas turas. Pakeitus formulę visų lygos komandų taškai ir vietos bus
            perskaičiuoti pagal naujus koeficientus.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLaukiaPatvirtinimo(null)}>Atšaukti</Button>
          <Button variant="contained" onClick={patvirtinti}>
            Patvirtinti
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
