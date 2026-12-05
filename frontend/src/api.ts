import axios from 'axios'

// Visos užklausos eina į /api/... (Vite jas perduoda į Spring Boot)
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true
})
// Prisijungęs naudotojas (toks, kokį grąžina backend)
export type Vartotojas = {
  id: number
  vardas: string
  pavarde: string
  prisijungimoVardas: string
  role: 'IS_NAUDOTOJAS' | 'LYGOS_ADMINISTRATORIUS' | 'ADMINISTRATORIUS'
}

// Klaidos tekstas iš backend (pvz. „Neteisingi lygos duomenys“)
export function klaidosTekstas(e: unknown) {
  if (axios.isAxiosError(e)) {
    if (typeof e.response?.data === 'string' && e.response.data) return e.response.data
    if (e.response?.status === 403) return 'Neturite teisių'
    if (e.response?.status === 401) return 'Prisijunkite'
  }
  return 'Įvyko klaida'
}

// Backend reikšmės (enum) lietuviškai, pvz. tekstas('VIESA') -> 'Vieša'
const TEKSTAI: Record<string, string> = {
  PRIVATI: 'Privati',
  VIESA: 'Vieša',
  ATIDARYTAS: 'Atidarytas',
  UZDARYTAS: 'Uždarytas',
  NEPRASIDEJES: 'Neprasidėjęs',
  VYKSTANTIS: 'Vykstantis',
  PASIBAIGES: 'Pasibaigęs',
  GYVATELE: 'Gyvatėlė',
  ATSITIKTINIS: 'Atsitiktinis',
  IZAIDEJAS: 'Įžaidėjas',
  ATAKUOJANTIS_GYNEJAS: 'Atakuojantis gynėjas',
  LENGVASIS_KRASTO_PUOLEJAS: 'Lengvasis krašto puolėjas',
  SUNKUSIS_KRASTO_PUOLEJAS: 'Sunkusis krašto puolėjas',
  VIDURIO_PUOLEJAS: 'Vidurio puolėjas',
  SVEIKAS: 'Sveikas',
  TRAUMUOTAS: 'Traumuotas',
  STARTO_PENKETO_ZAIDEJAS: 'Starto penketas',
  ATSARGINIS_ZAIDEJAS: 'Atsarginis',
  NEAKTYVUS_ZAIDEJAS: 'Neaktyvus',
  IS_NAUDOTOJAS: 'IS naudotojas',
  LYGOS_ADMINISTRATORIUS: 'Lygos administratorius',
  ADMINISTRATORIUS: 'Administratorius',
}

export function tekstas(reiksme: string | null | undefined) {
  if (reiksme == null) return '—'
  return TEKSTAI[reiksme] ?? reiksme
}

// Kai backend grąžina "paskyra užblokuota", pranešame App komponentui
api.interceptors.response.use(
  r => r,
  error => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 403 &&
      (error.response.data as any)?.kodas === 'UZBLOKUOTAS'
    ) {
      window.dispatchEvent(new Event('uzblokuotas'))
    }
    return Promise.reject(error)
  }
)
