import React, { useEffect, useState } from 'react'
import { LogOut, ShieldCheck, User } from 'lucide-react'
import { AdminDashboard } from './components/admin/AdminDashboard'
import { AuthScreen } from './components/auth/AuthScreen'
import { EmployeePortal } from './components/employee/EmployeeViews'
import { CompanyLogo, ToastStack } from './components/ui/Primitives'
import { AppProvider, useApp } from './context/AppContext'
import { formatTimeWithSeconds } from './utils/calculations'

const AppShell: React.FC = () => {
  const { state, currentEmployee, switchRole, logout, toasts, dismissToast } = useApp()
  const [clock, setClock] = useState(() => formatTimeWithSeconds(new Date()))

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatTimeWithSeconds(new Date())), 1000)
    return () => window.clearInterval(id)
  }, [])

  if (!state.isAuthenticated) {
    return (
      <>
        <AuthScreen />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    )
  }

  return (
    <div className="grid-backdrop min-h-screen bg-[#F4F7FB] text-[#0F172A]">
      {/* Crisp Navy Blue Top Header Bar */}
      <header className="sticky top-0 z-40 border-b border-[#091736] bg-[#0F2557] shadow-[0_4px_14px_rgba(15,37,87,0.18)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <CompanyLogo lightText />
            </div>
            <div className="sm:hidden">
              <CompanyLogo compact lightText />
            </div>
            <div className="hidden h-7 w-px bg-white/20 md:block" />
            <div className="hidden leading-tight md:block">
              <div className="font-mono text-xs font-bold tracking-wider text-white">
                {clock}
              </div>
              <div className="font-mono text-[9.5px] uppercase text-blue-200">
                {new Date().toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Demo Role Toggle: Staff vs Admin */}
            <div
              className="flex items-center rounded-sm border border-white/25 bg-[#091736] p-0.5"
              role="group"
              aria-label="Demo role switcher"
            >
              <button
                type="button"
                onClick={() => switchRole('employee')}
                className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition sm:px-3 ${
                  state.activeRole === 'employee'
                    ? 'bg-white text-[#0F2557] shadow-sm'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                <User className="h-3 w-3" />
                <span>Staff</span>
              </button>
              <button
                type="button"
                onClick={() => switchRole('admin')}
                className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition sm:px-3 ${
                  state.activeRole === 'admin'
                    ? 'bg-white text-[#0F2557] shadow-sm'
                    : 'text-blue-200 hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3 w-3" />
                <span>Admin</span>
              </button>
            </div>

            <div className="hidden items-center gap-2 border-l border-white/20 pl-3 sm:flex">
              <div className="relative">
                <img
                  src={currentEmployee.avatarUrl}
                  alt={currentEmployee.name}
                  className="h-8 w-8 rounded-sm border border-white/50 object-cover"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#0F2557] bg-[#16A34A]" title="Active" />
              </div>
              <div className="hidden leading-tight lg:block">
                <div className="text-xs font-bold text-white">
                  {state.activeRole === 'admin' ? 'Sirisha Rao' : currentEmployee.name}
                </div>
                <div className="font-mono text-[9.5px] uppercase text-blue-200">
                  {state.activeRole === 'admin' ? 'Owner / Admin' : currentEmployee.department}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/25 bg-white/10 text-white transition hover:border-[#FCA5A5] hover:bg-[#DC2626]"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main>{state.activeRole === 'admin' ? <AdminDashboard /> : <EmployeePortal />}</main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  )
}

export default App
