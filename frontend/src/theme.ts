import { createTheme } from '@mui/material/styles'

// Bendra programos išvaizda (1 dizaino variantas „Statistikos lapas“):
// tamsi viršutinė juosta, oranžinis akcentas, siauras šriftas antraštėms, ploni rėmeliai vietoj šešėlių.
// Šriftai įkeliami index.html faile (Google Fonts); be interneto naudojami sistemos šriftai.
export const spalvos = {
  fonas: '#f4f3ef',
  popierius: '#ffffff',
  rasalas: '#16191f',
  rasalas2: '#4a505c',
  rasalas3: '#8a8f99',
  linija: '#e3e1da',
  linija2: '#eeede8',
  antrastesFonas: '#faf9f6',
  akcentas: '#c94f1b',
  akcentasSviesus: '#fbeee7',
  sekme: '#2f7d4f',
  klaida: '#b3261e',
}

export const antrastesSriftas = '"Barlow Condensed", "Arial Narrow", sans-serif'
const tekstoSriftas = '"IBM Plex Sans", "Segoe UI", Roboto, Arial, sans-serif'

const antraste = (dydis: number, storis = 700) => ({
  fontFamily: antrastesSriftas,
  fontWeight: storis,
  fontSize: dydis,
  lineHeight: 1.1,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.02em',
})

export const tema = createTheme({
  palette: {
    mode: 'light',
    primary: { main: spalvos.akcentas, dark: '#a83f12', light: '#e2713f', contrastText: '#fff' },
    secondary: { main: spalvos.rasalas, contrastText: '#fff' },
    error: { main: spalvos.klaida },
    success: { main: spalvos.sekme },
    background: { default: spalvos.fonas, paper: spalvos.popierius },
    text: { primary: spalvos.rasalas, secondary: spalvos.rasalas2, disabled: spalvos.rasalas3 },
    divider: spalvos.linija,
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: tekstoSriftas,
    h1: antraste(56),
    h2: antraste(48),
    h3: antraste(40),
    h4: antraste(42),
    h5: antraste(28),
    h6: antraste(20, 600),
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    body1: { fontSize: '0.9375rem' },
    body2: { fontSize: '0.8125rem' },
    overline: { fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 500, letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums' },
        // Paprastos nuorodos (react-router Link) – rašalo spalvos su subtiliu pabraukimu, užvedus – oranžinės.
        // :where() – nulinis specifiškumas, kad mygtukai-nuorodos ir sx stiliai šių taisyklių neperrašytų.
        ':where(a:not(.MuiButtonBase-root))': {
          color: spalvos.rasalas,
          fontWeight: 500,
          textDecorationColor: '#cfccc3',
          textUnderlineOffset: '3px',
        },
        ':where(a:not(.MuiButtonBase-root):hover)': {
          color: spalvos.akcentas,
          textDecorationColor: spalvos.akcentas,
        },
      },
    },
    MuiAppBar: {
      defaultProps: { color: 'secondary', elevation: 0 },
      styleOverrides: { root: { border: 0 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        elevation0: { border: `1px solid ${spalvos.linija}` },
        rounded: { borderRadius: 8 },
      },
    },
    MuiCard: { defaultProps: { elevation: 0 } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 500 },
        sizeSmall: { fontSize: '0.8125rem', padding: '4px 10px' },
        outlined: { borderColor: '#dcd9d0' },
      },
    },
    MuiInputBase: { styleOverrides: { root: { fontSize: '0.9375rem' } } },
    MuiMenuItem: { styleOverrides: { root: { fontSize: '0.9375rem' } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: '#fff', borderRadius: 6 },
        notchedOutline: { borderColor: '#dcd9d0' },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${spalvos.linija2}`, padding: '11px 16px' },
        sizeSmall: { padding: '9px 16px' },
        head: {
          fontSize: 11,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          color: spalvos.rasalas3,
          backgroundColor: spalvos.antrastesFonas,
          borderBottom: `1px solid ${spalvos.linija}`,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 5, fontWeight: 500 } } },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 6, alignItems: 'center' },
        standardInfo: { backgroundColor: '#eef2f6', color: '#2c3e50', border: '1px solid #dce4ec' },
        standardSuccess: { backgroundColor: '#edf5ef', color: '#1f5135', border: '1px solid #d3e6d9' },
        standardError: { backgroundColor: '#fbefee', color: '#7a1b15', border: '1px solid #f0d3d0' },
        standardWarning: { backgroundColor: '#fbf4e8', color: '#6b4a12', border: '1px solid #f0e0c2' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          color: spalvos.rasalas2,
          borderColor: spalvos.linija,
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: spalvos.rasalas, color: '#fff' },
        },
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 10 } } },
    MuiMenu: { styleOverrides: { paper: { border: `1px solid ${spalvos.linija}` } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 500 } } },
  },
})
