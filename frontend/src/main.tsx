import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { tema } from './theme'
import { AuthProvider } from './AuthContext'
import App from './App'
import { LygaProvider } from './LygaContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={tema}>
      <BrowserRouter>
        <AuthProvider>
          <LygaProvider> 
            <CssBaseline />
            <App />
          </LygaProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>,
)
