import axios from 'axios'

// Visos užklausos eina į /api/... (Vite jas perduoda į Spring Boot)
export const api = axios.create({ baseURL: '/api' })

// Prisijungęs naudotojas (toks, kokį grąžina backend)
export type Vartotojas = {
  id: number
  vardas: string
  pavarde: string
  prisijungimoVardas: string
  role: 'IS_NAUDOTOJAS' | 'LYGOS_ADMINISTRATORIUS' | 'ADMINISTRATORIUS'
}
