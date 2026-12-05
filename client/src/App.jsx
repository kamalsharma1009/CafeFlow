import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from './components/ui/index.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { BranchProvider } from './context/BranchContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { UiModeProvider } from './context/UiModeContext.jsx';
import { AppRouter } from './routes/AppRouter.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <UiModeProvider>
              <BranchProvider>
                <SocketProvider>
                  <BrowserRouter>
                    <AppRouter />
                  </BrowserRouter>
                  <ToastContainer />
                </SocketProvider>
              </BranchProvider>
            </UiModeProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
