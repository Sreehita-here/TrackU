import { MotionConfig } from 'framer-motion'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import RequireAuth from './components/RequireAuth'
import { AuthProvider } from './hooks/useAuth'
import { ThemeProvider } from './hooks/useTheme'
import AuthCallback from './pages/AuthCallback'
import Habits from './pages/Habits'
import Login from './pages/Login'
import Notes from './pages/Notes'
import Progress from './pages/Progress'
import Tick from './pages/Tick'
import Todo from './pages/Todo'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/tick" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route path="/tick" element={<Tick />} />
                <Route path="/todo" element={<Todo />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/habits" element={<Habits />} />
                <Route path="/notes" element={<Notes />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/tick" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}
