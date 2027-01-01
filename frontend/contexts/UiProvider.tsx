'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { adminTheme } from '@/components/dashboard/adminTheme';
import { ThemeProvider, createTheme, Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';

type Severity = 'success' | 'error' | 'info' | 'warning';
type ConfirmOptions = { title?: string; confirmLabel?: string };
const theme = createTheme({ palette: { primary: { main: '#2563eb' }, secondary: { main: '#60a5fa' } }, typography: { fontFamily: 'var(--font-dm), sans-serif', button: { textTransform: 'none', fontWeight: 600 } }, shape: { borderRadius: 10 } });
const Context = createContext<{notify:(message:string,severity?:Severity)=>void;confirm:(message:string,options?:ConfirmOptions)=>Promise<boolean>;darkMode:boolean;toggleDarkMode:()=>void} | null>(null);
export function useUi() { const value=useContext(Context); if(!value)throw Error('UiProvider is required'); return value; }

export function UiProvider({children}:{children:React.ReactNode}) {
  const pathname = usePathname();
  const [queue,setQueue]=useState<{id:number;message:string;severity:Severity}[]>([]);
  const sequence=useRef(0);
  const [question,setQuestion]=useState('');
  const [confirmOptions,setConfirmOptions]=useState<ConfirmOptions>({});
  const resolver=useRef<((value:boolean)=>void)|null>(null);
  const [mounted,setMounted]=useState(false);
  const [darkMode,setDarkMode]=useState(false);

  // The public website is light unless the visitor chose dark; the admin and sign-in pages style themselves.
  useEffect(()=>{
    setMounted(true);
    try {
      const dark = localStorage.getItem('s3olabs-theme') === 'dark';
      setDarkMode(dark);
      if (dark) document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');
    } catch {}
  },[]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const next = !prev;
      if (next) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      try { localStorage.setItem('s3olabs-theme', next ? 'dark' : 'light'); } catch {}
      return next;
    });
  }, []);

  const notify=useCallback((message:string,severity:Severity='info')=>{setQueue(q=>[...q,{id:++sequence.current,message,severity}]);},[]);
  const confirm=useCallback((message:string,options:ConfirmOptions={})=>new Promise<boolean>(resolve=>{resolver.current?.(false);resolver.current=resolve;setConfirmOptions(options);setQuestion(message);}),[]);
  function answer(value:boolean){resolver.current?.(value);resolver.current=null;setQuestion('');}
  const toast=queue[0];

  return (
    <ThemeProvider theme={pathname?.startsWith('/admin') ? adminTheme : theme}>
      <Context.Provider value={{notify,confirm,darkMode,toggleDarkMode}}>
        {children}
        {mounted && (
          <>
            <Snackbar key={toast?.id} open={!!toast} autoHideDuration={toast?.severity==='error'?8000:4500} anchorOrigin={{vertical:'bottom',horizontal:'right'}} onClose={(_,reason)=>{if(reason!=='clickaway')setQueue(q=>q.slice(1));}}>
              <Alert severity={toast?.severity || 'info'} variant="filled" onClose={()=>setQueue(q=>q.slice(1))} sx={{width:'100%',boxShadow:4}}>{toast?.message}</Alert>
            </Snackbar>
            <Dialog open={!!question} onClose={()=>answer(false)} aria-labelledby="confirmation-title">
              <DialogTitle id="confirmation-title">{confirmOptions.title || 'Confirm deletion'}</DialogTitle>
              <DialogContent><DialogContentText>{question}</DialogContentText></DialogContent>
              <DialogActions><Button autoFocus onClick={()=>answer(false)}>Cancel</Button><Button color="error" variant="contained" onClick={()=>answer(true)}>{confirmOptions.confirmLabel || 'Delete'}</Button></DialogActions>
            </Dialog>
          </>
        )}
      </Context.Provider>
    </ThemeProvider>
  );
}
