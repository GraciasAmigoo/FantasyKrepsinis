import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import CssBaseline from '@mui/material/CssBaseline'
import { AuthProvider } from './AuthContext'
import App from './App'
import { LygaProvider } from './LygaContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LygaProvider> 
          <CssBaseline />
          <App />
        </LygaProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
