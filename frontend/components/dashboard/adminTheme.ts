import { createTheme } from '@mui/material/styles';

export const adminTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#6050e0', light: '#9183f4', dark: '#4030d0', contrastText: '#ffffff' },
    secondary: { main: '#8174ee' },
    background: { default: '#090d20', paper: '#111831' },
    text: { primary: '#f2f3ff', secondary: '#a0aac6' },
    divider: '#26304e',
    success: { main: '#41d6a4' },
    error: { main: '#fb8499' },
    warning: { main: '#e7bd76' },
    info: { main: '#9183f4' },
  },
  typography: {
    fontFamily: 'var(--font-dm), sans-serif',
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600, fontSize: '12px' },
    h6: { fontWeight: 600, letterSpacing: '-0.025em' },
  },
  shape: { borderRadius: 14 },
  components: {
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 38, paddingInline: 15, borderRadius: 12,
          variants: [
            { props: { variant: 'contained', color: 'primary' }, style: {
              background: 'linear-gradient(125deg, #6050e0, #4030d0)',
              boxShadow: '0 8px 22px -14px rgba(80, 64, 224, 0.55)',
              '&:hover': { background: 'linear-gradient(125deg, #6b5beb, #4e3bdb)' },
              '&.Mui-disabled': { background: '#252b44', color: '#74809c' },
            } },
            { props: { variant: 'outlined', color: 'primary' }, style: { borderColor: '#4b427f', color: '#beb6ff', '&:hover': { borderColor: '#7668df', background: '#1b1a3b' } } },
            { props: { variant: 'text', color: 'primary' }, style: { color: '#beb6ff' } },
          ],
        },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 12, color: '#aab4d0', '&:hover': { background: '#202945' } } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: '#0c132b', borderRadius: 12, fontSize: 13, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#596080' }, '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#8070ee' } },
        notchedOutline: { borderColor: '#2b3655' },
        input: { paddingBlock: 12 },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { color: '#9ca8c5', fontSize: 13, '&.Mui-focused': { color: '#beb6ff' } } } },
    MuiFormHelperText: { styleOverrides: { root: { marginInline: 0, fontSize: 11 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999, fontSize: 10, fontWeight: 500, variants: [{ props: { variant: 'outlined', color: 'primary' }, style: { color: '#beb6ff', borderColor: '#4b427f' } }] }, outlined: { borderColor: '#3a4361' } } },
    MuiDialog: { styleOverrides: { paper: { backgroundImage: 'none', border: '1px solid #303857', borderRadius: 24, boxShadow: 'inset 0 1px 0 rgba(211, 202, 255, 0.06), 0 30px 90px rgba(0, 0, 0, 0.5)' } } },
    MuiDialogTitle: { styleOverrides: { root: { padding: '23px 25px 18px', fontSize: 20 } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '16px 25px 24px' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '17px 25px', backgroundColor: '#0c132b', borderTop: '1px solid #26304e', gap: 6 } } },
    MuiMenu: { styleOverrides: { paper: { backgroundImage: 'none', border: '1px solid #303857', borderRadius: 16, boxShadow: '0 18px 50px rgba(0, 0, 0, 0.4)' } } },
    MuiAccordion: { styleOverrides: { root: { backgroundColor: '#0d152e', backgroundImage: 'none', border: '1px solid rgba(137, 122, 222, 0.17)', borderRadius: 16, boxShadow: 'inset 0 1px 0 rgba(211, 202, 255, 0.04)', '&::before': { display: 'none' }, '&:first-of-type, &:last-of-type': { borderRadius: 16 } } } },
    MuiAccordionSummary: { styleOverrides: { root: { minHeight: 54 }, content: { gap: 10, alignItems: 'center' } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiTooltip: { styleOverrides: { tooltip: { background: '#303956', fontSize: 11 } } },
    MuiSlider: { styleOverrides: { root: { width: 'calc(100% - 16px)', marginInline: 8 }, markLabel: { color: '#a0aac6', fontSize: 11 } } },
  },
});
