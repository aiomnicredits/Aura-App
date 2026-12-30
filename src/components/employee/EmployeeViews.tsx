import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Flame,
  Home,
  Landmark,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MoreHorizontal,
  Plus,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Upload,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { ExpenseCategory, LeaveType, PunchMeta } from '../../types'
import {
  calculateDaysBetween,
  formatCurrency,
  formatDateShort,
  formatDurationHMS,
  formatHours,
  generateReceiptSvg,
  getTodayISO,
  haversineDistanceMeters,
  offsetGpsByMeters,
} from '../../utils/calculations'
import { downloadSalarySlipPDF } from '../../utils/exports'
import { EmployeeDirectory } from '../directory/EmployeeDirectory'
import { FinanceHub } from '../finance/FinanceHub'
import { GeoPinModal } from '../attendance/GeoPinModal'
import { OfficeRadar } from '../attendance/OfficeRadar'
import { SelfieModal } from '../attendance/SelfieModal'
import { PaySlipModal } from '../payroll/PaySlipModal'
import { InitialsBadge, ModalShell, StatusBadge } from '../ui/Primitives'

export type EmployeeTab =
  | 'home'
  | 'attendance'
  | 'finance'
  | 'leave'
  | 'expenses'
  | 'directory'
  | 'profile'

export const EmployeePortal: React.FC = () => {
  const {
    state,
    currentEmployee,
    payrollByEmployeeId,
    setSimulatedDistance,
    setUseRealGps,
    punchIn,
    punchOut,
    applyLeave,
    submitExpense,
    switchCurrentEmployee,
    logout,
    notify,
  } = useApp()

  const [tab, setTab] = useState<EmployeeTab>('home')
  const [financeInitialSub, setFinanceInitialSub] = useState<'loans' | 'incentives'>('loans')
  const [moreOpen, setMoreOpen] = useState(false)
  const [liveSeconds, setLiveSeconds] = useState(0)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [realCoords, setRealCoords] = useState<{ lat: number; lng: number; distance: number } | null>(null)

  // Modals
  const [selfieMode, setSelfieMode] = useState<'CHECK-IN' | 'CHECK-OUT' | null>(null)
  const [inspectSelfie, setInspectSelfie] = useState<{ url: string; label: string; meta: string } | null>(null)
  const [geoPinTarget, setGeoPinTarget] = useState<{ punch: PunchMeta; label: string } | null>(null)
  const [paySlipOpen, setPaySlipOpen] = useState(false)
  const [receiptPreview, setReceiptPreview] = useState<{ url: string; title: string } | null>(null)

  // Leave form state
  const [leaveType, setLeaveType] = useState<LeaveType>('Casual')
  const [leaveStart, setLeaveStart] = useState(getTodayISO())
  const [leaveEnd, setLeaveEnd] = useState(getTodayISO())
  const [leaveReason, setLeaveReason] = useState('')

  // Expense form state
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Travel')
  const [expAmount, setExpAmount] = useState('')
  const [expDate, setExpDate] = useState(getTodayISO())
  const [expTitle, setExpTitle] = useState('')
  const [expDesc, setExpDesc] = useState('')
  const [expReceipt, setExpReceipt] = useState<string>('')

  const todayISO = getTodayISO()
  const myRecords = useMemo(
    () =>
      state.attendance
        .filter((a) => a.employeeId === currentEmployee.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.attendance, currentEmployee.id]
  )
  const todayRecord = useMemo(
    () => myRecords.find((r) => r.date === todayISO),
    [myRecords, todayISO]
  )
  const myLeaves = useMemo(
    () => state.leaves.filter((l) => l.employeeId === currentEmployee.id),
    [state.leaves, currentEmployee.id]
  )
  const myExpenses = useMemo(
    () => state.expenses.filter((e) => e.employeeId === currentEmployee.id),
    [state.expenses, currentEmployee.id]
  )
  const myIncentives = useMemo(
    () => state.incentives.filter((i) => i.employeeId === currentEmployee.id),
    [state.incentives, currentEmployee.id]
  )
  const payroll = payrollByEmployeeId[currentEmployee.id]

  // Live working hours ticker when punched in and not yet punched out
  useEffect(() => {
    if (!todayRecord?.checkIn) {
      setLiveSeconds(0)
      return
    }
    if (todayRecord.checkOut) {
      setLiveSeconds(todayRecord.workingMinutes * 60)
      return
    }
    const baseSeconds = todayRecord.workingMinutes * 60
    const startMs = Date.now()
    setLiveSeconds(baseSeconds)
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startMs) / 1000)
      setLiveSeconds(baseSeconds + elapsed)
    }, 1000)
    return () => window.clearInterval(id)
  }, [todayRecord?.id, todayRecord?.checkIn?.timestamp, todayRecord?.checkOut?.timestamp, todayRecord?.workingMinutes])

  // Distance & coordinates calculation
  const effectiveDistance =
    state.useRealGps && realCoords ? realCoords.distance : state.simulatedDistanceMeters
  const effectiveCoords =
    state.useRealGps && realCoords
      ? { lat: realCoords.lat, lng: realCoords.lng }
      : offsetGpsByMeters(state.settings.lat, state.settings.lng, effectiveDistance, 42)
  const insideZone = effectiveDistance <= state.settings.allowedRadiusMeters

  const hasCheckedIn = Boolean(todayRecord?.checkIn)
  const hasCheckedOut = Boolean(todayRecord?.checkOut)

  const handleFetchRealGps = () => {
    if (!navigator.geolocation) {
      notify('error', 'GPS Not Supported', 'Your browser does not expose geolocation.')
      return
    }
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = haversineDistanceMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          state.settings.lat,
          state.settings.lng
        )
        setRealCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, distance: dist })
        setUseRealGps(true)
        setGpsLoading(false)
        notify(
          dist <= state.settings.allowedRadiusMeters ? 'success' : 'warning',
          `Live GPS Locked: ${dist}m away`,
          dist <= state.settings.allowedRadiusMeters
            ? 'Inside office geo-fence!'
            : `Outside ${state.settings.allowedRadiusMeters}m zone.`
        )
      },
      () => {
        setGpsLoading(false)
        notify('warning', 'GPS Permission Unavailable', 'Use the Demo Radar slider or Inside/Outside buttons.')
      },
      { enableHighAccuracy: true, timeout: 7000 }
    )
  }

  const handleSelfieConfirmed = (selfieUrl: string) => {
    if (selfieMode === 'CHECK-IN') {
      punchIn({
        selfieUrl,
        lat: effectiveCoords.lat,
        lng: effectiveCoords.lng,
        distanceMeters: effectiveDistance,
      })
    } else if (selfieMode === 'CHECK-OUT') {
      punchOut({
        selfieUrl,
        lat: effectiveCoords.lat,
        lng: effectiveCoords.lng,
        distanceMeters: effectiveDistance,
      })
    }
    setSelfieMode(null)
  }

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!leaveReason.trim()) {
      notify('error', 'Reason Required', 'Please share a brief reason for your leave.')
      return
    }
    if (leaveEnd < leaveStart) {
      notify('error', 'Invalid Date Range', 'End date must be on or after start date.')
      return
    }
    applyLeave({
      type: leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: leaveReason,
    })
    setLeaveReason('')
  }

  const handleReceiptFile = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setExpReceipt(reader.result)
        notify('success', 'Receipt Attached', file.name)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number(expAmount)
    if (!expTitle.trim() || !amt || amt <= 0) {
      notify('error', 'Missing Details', 'Enter a valid expense title and amount.')
      return
    }
    const receipt =
      expReceipt ||
      generateReceiptSvg(
        expTitle,
        expCategory,
        amt,
        expDate,
        `AW-${Math.floor(1000 + Math.random() * 8999)}`
      )
    submitExpense({
      category: expCategory,
      amount: amt,
      date: expDate,
      title: expTitle,
      description: expDesc || `${expCategory} reimbursement request`,
      receiptUrl: receipt,
    })
    setExpTitle('')
    setExpAmount('')
    setExpDesc('')
    setExpReceipt('')
  }

  const navItems: Array<{ id: EmployeeTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-4 w-4" /> },
    { id: 'attendance', label: 'Attend', icon: <MapPin className="h-4 w-4" /> },
    { id: 'finance', label: 'Finance', icon: <Landmark className="h-4 w-4" /> },
    { id: 'leave', label: 'Leave', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'expenses', label: 'Claims', icon: <Receipt className="h-4 w-4" /> },
    { id: 'directory', label: 'Directory', icon: <Users className="h-4 w-4" /> },
    { id: 'profile', label: 'Payroll', icon: <Wallet className="h-4 w-4" /> },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">
      {/* Desktop inline tab bar (for wide screens alongside mobile bottom bar) */}
      <div className="mb-5 hidden items-center justify-between gap-4 border-b border-[#E2E8F0] pb-3 lg:flex">
        <div className="flex items-center gap-1.5">
          {navItems.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 rounded-sm border px-4 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'border-[#0F2557] bg-[#DBEAFE] text-[#1E3A8A]'
                    : 'border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                {item.icon}
                {item.id === 'profile' ? 'Profile & Payroll' : item.id === 'attendance' ? 'Attendance' : item.id === 'expenses' ? 'Expenses' : item.label}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase text-[#64748B]">Preview Staff:</span>
          <select
            value={currentEmployee.id}
            onChange={(e) => switchCurrentEmployee(e.target.value)}
            className="cred-input rounded-sm px-2.5 py-1.5 font-mono text-[11px] text-[#0F172A]"
          >
            {state.employees.map((e) => (
              <option key={e.id} value={e.id} className="bg-[#FFFFFF]">
                {e.name} ({e.department})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ===== TAB 1: HOME ===== */}
      {tab === 'home' && (
        <div className="space-y-5 animate-fade-up">
          {/* Hero Greeting + Live Working Hours */}
          <div className="cred-card-gold relative overflow-hidden rounded-sm p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <InitialsBadge
                  name={currentEmployee.name}
                  size="lg"
                  accent={currentEmployee.department === 'IT' ? 'navy' : 'emerald'}
                  statusDot={todayRecord?.status || 'Absent'}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={currentEmployee.department} dot={false} />
                    <span className="font-mono text-[10px] text-[#64748B]">
                      {currentEmployee.employeeCode}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                    {currentEmployee.name}
                  </h2>
                  <p className="text-xs text-[#475569]">{currentEmployee.designation}</p>
                </div>
              </div>

              <div className="rounded-sm border border-[#0F2557]/35 bg-[#F8FAFC] px-4 py-3 sm:text-right">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0F2557] sm:justify-end">
                  <Clock className="h-3.5 w-3.5" />
                  {hasCheckedIn && !hasCheckedOut ? 'Live Shift Timer' : "Today's Total Hours"}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tracking-wider text-[#0F172A] sm:text-3xl">
                  {formatDurationHMS(liveSeconds)}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                  Shift {state.settings.shiftStart} – {state.settings.shiftEnd} ({state.settings.gracePeriodMinutes}m grace)
                </div>
              </div>
            </div>

            {/* Quick status strip & punch trigger */}
            <div className="mt-5 flex flex-col gap-3 border-t border-[#CBD5E1] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <StatusBadge label={todayRecord?.status || 'Absent'} />
                <span className="font-mono text-[11px] text-[#475569]">
                  In: <strong className="text-[#0F172A]">{todayRecord?.checkIn?.timeDisplay || '--:--'}</strong>
                </span>
                <span className="text-[#384F78]">•</span>
                <span className="font-mono text-[11px] text-[#475569]">
                  Out: <strong className="text-[#0F172A]">{todayRecord?.checkOut?.timeDisplay || '--:--'}</strong>
                </span>
                <span className="text-[#384F78]">•</span>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    insideZone ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {insideZone ? `In Zone (${effectiveDistance}m)` : `Outside (${effectiveDistance}m)`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setTab('attendance')}
                className="cred-btn-gold flex items-center justify-center gap-2 rounded-sm px-5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.12em]"
              >
                <Camera className="h-4 w-4" />
                {!hasCheckedIn
                  ? 'Open Radar & Punch In'
                  : !hasCheckedOut
                  ? 'Punch Out with Selfie'
                  : 'View Today Verification'}
              </button>
            </div>
          </div>

          {/* 4 Luxury Metric Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="cred-card cred-card-interactive rounded-sm p-4">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                Est. Net Pay
              </div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#1E3A8A]">
                {formatCurrency(payroll.netPayable)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {payroll.monthLabel}
              </div>
            </div>
            <div className="cred-card cred-card-interactive rounded-sm p-4">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                {currentEmployee.department} Incentives
              </div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#16A34A]">
                +{formatCurrency(payroll.incentivesTotal)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {myIncentives.length} milestones
              </div>
            </div>
            <div className="cred-card cred-card-interactive rounded-sm p-4">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                Leave Balance
              </div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#0F172A]">
                {currentEmployee.leaveBalance.Casual +
                  currentEmployee.leaveBalance.Sick +
                  currentEmployee.leaveBalance.Emergency}{' '}
                <span className="text-xs font-medium text-[#64748B]">days</span>
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#D97706]">
                {myLeaves.filter((l) => l.status === 'Pending').length} pending
              </div>
            </div>
            <div className="cred-card cred-card-interactive rounded-sm p-4">
              <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                Late Marks
              </div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#D97706]">
                {payroll.lateMarks}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {state.settings.lateMarksPerHalfDayDeduction} = 0.5 day cut
              </div>
            </div>
          </div>

          {/* Dedicated Finance & Directory Quick-Action Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setFinanceInitialSub('loans')
                setTab('finance')
              }}
              className="cred-card cred-card-interactive flex items-center gap-3 rounded-sm p-3.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#EFF6FF] text-[#0F2557]">
                <Landmark className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-bold uppercase text-[#0F172A]">
                  My Loans
                </div>
                <div className="font-mono text-[9.5px] text-[#64748B]">EMI &amp; Advances</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setFinanceInitialSub('incentives')
                setTab('finance')
              }}
              className="cred-card cred-card-interactive flex items-center gap-3 rounded-sm p-3.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#DCFCE7] text-[#15803D]">
                <Award className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-bold uppercase text-[#0F172A]">
                  Incentives
                </div>
                <div className="font-mono text-[9.5px] text-[#15803D]">
                  +{formatCurrency(payroll.incentivesTotal)}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTab('directory')}
              className="cred-card cred-card-interactive flex items-center gap-3 rounded-sm p-3.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#EFF6FF] text-[#0F2557]">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-bold uppercase text-[#0F172A]">
                  Directory
                </div>
                <div className="font-mono text-[9.5px] text-[#64748B]">
                  {state.employees.length} Staff
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTab('expenses')}
              className="cred-card cred-card-interactive flex items-center gap-3 rounded-sm p-3.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#FEF3C7] text-[#B45309]">
                <Receipt className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-bold uppercase text-[#0F172A]">
                  Expenses
                </div>
                <div className="font-mono text-[9.5px] text-[#64748B]">Claims &amp; Bills</div>
              </div>
            </button>
          </div>

          {/* Quick action grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Incentives snapshot */}
            <div className="cred-card rounded-sm p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
                    {currentEmployee.department === 'IT'
                      ? 'IT & AI Calling Incentives'
                      : 'Telecaller / Editor Earnings'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  className="font-mono text-[10px] font-bold uppercase text-[#0F2557] hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="space-y-2.5">
                {myIncentives.slice(0, 3).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">{inc.label}</p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        {inc.metricValue} • {formatDateShort(inc.date)}
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 font-mono text-xs font-bold text-[#16A34A]">
                      +{formatCurrency(inc.amount)}
                    </span>
                  </div>
                ))}
                {myIncentives.length === 0 && (
                  <p className="py-4 text-center text-xs text-[#64748B]">
                    No incentive entries credited yet this month.
                  </p>
                )}
              </div>
            </div>

            {/* Recent activity */}
            <div className="cred-card rounded-sm p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
                    Latest Requests &amp; Claims
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('expenses')}
                  className="font-mono text-[10px] font-bold uppercase text-[#0F2557] hover:underline"
                >
                  New Claim
                </button>
              </div>
              <div className="space-y-2.5">
                {myLeaves.slice(0, 2).map((lv) => (
                  <div
                    key={lv.id}
                    className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {lv.type} Leave ({lv.days}d)
                      </p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        {formatDateShort(lv.startDate)}
                      </p>
                    </div>
                    <StatusBadge label={lv.status} />
                  </div>
                ))}
                {myExpenses.slice(0, 2).map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">{ex.title}</p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        {ex.category} • {formatCurrency(ex.amount)}
                      </p>
                    </div>
                    <StatusBadge label={ex.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile staff switcher for quick demo testing */}
          <div className="cred-card flex items-center justify-between gap-3 rounded-sm p-3 lg:hidden">
            <span className="font-mono text-[10px] uppercase text-[#64748B]">Switch Profile</span>
            <select
              value={currentEmployee.id}
              onChange={(e) => switchCurrentEmployee(e.target.value)}
              className="cred-input max-w-[210px] rounded-sm px-2.5 py-1.5 font-mono text-[11px]"
            >
              {state.employees.map((e) => (
                <option key={e.id} value={e.id} className="bg-[#FFFFFF]">
                  {e.name} ({e.department})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ===== TAB 2: SMART ATTENDANCE (GEO-FENCE + SELFIE) ===== */}
      {tab === 'attendance' && (
        <div className="space-y-5 animate-fade-up">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Live Radar */}
            <div className="lg:col-span-6">
              <OfficeRadar
                settings={state.settings}
                distanceMeters={effectiveDistance}
                useRealGps={state.useRealGps}
                gpsLoading={gpsLoading}
                onSimulateInside={() => setSimulatedDistance(24)}
                onSimulateOutside={() => setSimulatedDistance(165)}
                onSliderChange={(m) => setSimulatedDistance(m)}
                onFetchRealGps={handleFetchRealGps}
              />
            </div>

            {/* Punch Controls + Rule Engine */}
            <div className="flex flex-col gap-4 lg:col-span-6">
              <div className="cred-card-gold rounded-sm p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0F2557]">
                      Shift Attendance Control
                    </div>
                    <div className="mt-1 font-mono text-3xl font-bold text-[#0F172A]">
                      {formatDurationHMS(liveSeconds)}
                    </div>
                  </div>
                  <StatusBadge label={todayRecord?.status || 'Absent'} />
                </div>

                {/* Locked warning if outside zone */}
                {!insideZone && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-sm border border-[#DC2626]/50 bg-[#FEE2E2] p-3 text-xs text-[#B91C1C]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                    <div>
                      <strong className="text-[#B91C1C]">Punch Locked — Outside Geo-Fence</strong>
                      <p className="mt-0.5 text-[11px] text-[#B91C1C]/80">
                        You are {effectiveDistance}m away (allowed max {state.settings.allowedRadiusMeters}m).
                        Move inside the zone or tap <strong>Inside (24m)</strong> on the radar to demo punching.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={!insideZone || hasCheckedIn}
                    onClick={() => setSelfieMode('CHECK-IN')}
                    className="cred-btn-gold flex flex-col items-center justify-center gap-1.5 rounded-sm py-4 font-display text-xs font-bold uppercase tracking-[0.1em]"
                  >
                    <LogIn className="h-5 w-5" />
                    <span>{hasCheckedIn ? `In • ${todayRecord?.checkIn?.timeDisplay}` : 'Punch In'}</span>
                    <span className="font-mono text-[9px] font-medium opacity-80">
                      {!insideZone ? 'ZONE LOCKED' : hasCheckedIn ? 'VERIFIED' : 'SELFIE + GPS'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!insideZone || !hasCheckedIn || hasCheckedOut}
                    onClick={() => setSelfieMode('CHECK-OUT')}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-sm border py-4 font-display text-xs font-bold uppercase tracking-[0.1em] transition ${
                      insideZone && hasCheckedIn && !hasCheckedOut
                        ? 'border-[#16A34A] bg-[#16A34A] text-white shadow-[0_4px_0_#14532D] hover:brightness-105'
                        : 'cursor-not-allowed border-[#CBD5E1] bg-[#E2E8F0] text-[#94A3B8]'
                    }`}
                  >
                    <LogOut className="h-5 w-5" />
                    <span>
                      {hasCheckedOut ? `Out • ${todayRecord?.checkOut?.timeDisplay}` : 'Punch Out'}
                    </span>
                    <span className="font-mono text-[9px] font-medium opacity-80">
                      {!insideZone
                        ? 'ZONE LOCKED'
                        : !hasCheckedIn
                        ? 'CHECK-IN FIRST'
                        : hasCheckedOut
                        ? 'COMPLETED'
                        : 'SELFIE + GPS'}
                    </span>
                  </button>
                </div>

                {/* Today's captured selfies */}
                {(todayRecord?.checkIn || todayRecord?.checkOut) && (
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#CBD5E1] pt-4">
                    {todayRecord?.checkIn && (
                      <div className="rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] p-2">
                        <button
                          type="button"
                          onClick={() =>
                            setInspectSelfie({
                              url: todayRecord.checkIn!.selfieUrl,
                              label: 'Check-In Selfie Verification',
                              meta: `${todayRecord.checkIn!.timeDisplay} • ${todayRecord.checkIn!.distanceMeters}m from HQ`,
                            })
                          }
                          className="group relative block w-full overflow-hidden rounded-sm"
                        >
                          <img
                            src={todayRecord.checkIn.selfieUrl}
                            alt="Check-in selfie"
                            className="h-24 w-full object-cover transition group-hover:scale-105"
                          />
                          <span className="absolute bottom-1 left-1 rounded-sm bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#16A34A]">
                            IN • {todayRecord.checkIn.timeDisplay}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGeoPinTarget({ punch: todayRecord.checkIn!, label: 'Check-In' })
                          }
                          className="mt-1.5 flex w-full items-center justify-center gap-1 font-mono text-[10px] text-[#0F2557] hover:underline"
                        >
                          <MapPin className="h-3 w-3" /> {todayRecord.checkIn.distanceMeters}m GPS Pin
                        </button>
                      </div>
                    )}
                    {todayRecord?.checkOut && (
                      <div className="rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] p-2">
                        <button
                          type="button"
                          onClick={() =>
                            setInspectSelfie({
                              url: todayRecord.checkOut!.selfieUrl,
                              label: 'Check-Out Selfie Verification',
                              meta: `${todayRecord.checkOut!.timeDisplay} • ${todayRecord.checkOut!.distanceMeters}m from HQ`,
                            })
                          }
                          className="group relative block w-full overflow-hidden rounded-sm"
                        >
                          <img
                            src={todayRecord.checkOut.selfieUrl}
                            alt="Check-out selfie"
                            className="h-24 w-full object-cover transition group-hover:scale-105"
                          />
                          <span className="absolute bottom-1 left-1 rounded-sm bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#1E3A8A]">
                            OUT • {todayRecord.checkOut.timeDisplay}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGeoPinTarget({ punch: todayRecord.checkOut!, label: 'Check-Out' })
                          }
                          className="mt-1.5 flex w-full items-center justify-center gap-1 font-mono text-[10px] text-[#0F2557] hover:underline"
                        >
                          <MapPin className="h-3 w-3" /> {todayRecord.checkOut.distanceMeters}m GPS Pin
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Automatic Rule Engine Summary */}
              <div className="cred-card rounded-sm p-4">
                <div className="mb-2.5 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                  <ShieldCheck className="h-4 w-4 text-[#0F2557]" />
                  Auto Attendance Rule Engine
                </div>
                <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px]">
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="block text-[9.5px] uppercase text-[#64748B]">Shift Window</span>
                    <strong className="text-[#0F172A]">
                      {state.settings.shiftStart} – {state.settings.shiftEnd}
                    </strong>
                  </div>
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="block text-[9.5px] uppercase text-[#64748B]">Grace Period</span>
                    <strong className="text-[#16A34A]">+{state.settings.gracePeriodMinutes} mins</strong>
                  </div>
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="block text-[9.5px] uppercase text-[#64748B]">Half-Day Cutoff</span>
                    <strong className="text-[#D97706]">
                      +{state.settings.halfDayCutoffMinutes} mins late
                    </strong>
                  </div>
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="block text-[9.5px] uppercase text-[#64748B]">Late Rule</span>
                    <strong className="text-[#DC2626]">
                      {state.settings.lateMarksPerHalfDayDeduction} lates = ½ day
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Attendance History */}
          <div className="cred-card overflow-hidden rounded-sm">
            <div className="border-b border-[#E2E8F0] px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
              My Attendance Log ({myRecords.length} Days)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">In</th>
                    <th className="px-4 py-2.5">Out</th>
                    <th className="px-4 py-2.5">Hours</th>
                    <th className="px-4 py-2.5 text-right">Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {myRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#EFF4FA]">
                      <td className="px-4 py-3 font-mono text-[#1E293B]">{formatDateShort(rec.date)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={rec.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[#475569]">
                        {rec.checkIn?.timeDisplay || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#475569]">
                        {rec.checkOut?.timeDisplay || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">
                        {formatHours(rec.workingMinutes)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {rec.checkIn ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectSelfie({
                                  url: rec.checkIn!.selfieUrl,
                                  label: `${formatDateShort(rec.date)} Selfie`,
                                  meta: `${rec.checkIn!.timeDisplay} • ${rec.checkIn!.distanceMeters}m`,
                                })
                              }
                              className="h-7 w-7 overflow-hidden rounded-sm border border-[#0F2557]/60"
                              title="View selfie"
                            >
                              <img src={rec.checkIn.selfieUrl} alt="thumb" className="h-full w-full object-cover" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setGeoPinTarget({ punch: rec.checkIn!, label: rec.date })}
                              className="rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] p-1.5 text-[#0F2557] hover:border-[#0F2557]"
                              title="View GPS pin"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===== TAB 3: LEAVE MANAGEMENT ===== */}
      {tab === 'leave' && (
        <div className="space-y-5 animate-fade-up">
          {/* Leave Balances */}
          <div className="grid grid-cols-3 gap-3">
            {([
              { label: 'Casual Leave', count: currentEmployee.leaveBalance.Casual, color: 'text-[#1E3A8A]' },
              { label: 'Sick Leave', count: currentEmployee.leaveBalance.Sick, color: 'text-[#15803D]' },
              { label: 'Emergency', count: currentEmployee.leaveBalance.Emergency, color: 'text-[#B91C1C]' },
            ]).map((b) => (
              <div key={b.label} className="cred-card rounded-sm p-4 text-center">
                <div className={`font-display text-3xl font-bold ${b.color}`}>{b.count}</div>
                <div className="mt-1 font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                  {b.label}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Apply Form */}
            <form onSubmit={handleLeaveSubmit} className="cred-card-gold space-y-4 rounded-sm p-5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#0F2557]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                  Apply for Leave
                </h3>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase text-[#64748B]">
                  Leave Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Casual', 'Sick', 'Emergency'] as LeaveType[]).map((lt) => (
                    <button
                      key={lt}
                      type="button"
                      onClick={() => setLeaveType(lt)}
                      className={`rounded-sm border py-2 font-mono text-[10px] font-bold uppercase transition ${
                        leaveType === lt
                          ? 'border-[#0F2557] bg-[#DBEAFE] text-[#1E3A8A]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {lt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={leaveStart}
                    onChange={(e) => setLeaveStart(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={leaveEnd}
                    onChange={(e) => setLeaveEnd(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                    required
                  />
                </div>
              </div>

              <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[11px] text-[#475569]">
                Duration:{' '}
                <strong className="text-[#1E3A8A]">
                  {calculateDaysBetween(leaveStart, leaveEnd)} day(s)
                </strong>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Reason
                </label>
                <textarea
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Share brief context & handoff plan..."
                  className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-[0.14em]"
              >
                Submit Leave Request
              </button>
            </form>

            {/* Status Tracker */}
            <div className="cred-card rounded-sm p-5 lg:col-span-7">
              <h3 className="mb-4 font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                My Leave Status Tracker
              </h3>
              <div className="space-y-3">
                {myLeaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-display text-sm font-bold text-[#0F172A]">
                          {lv.type} Leave
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#0F2557]">
                          {lv.days} day{lv.days > 1 ? 's' : ''}
                        </span>
                        <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                          {formatDateShort(lv.startDate)} → {formatDateShort(lv.endDate)}
                        </p>
                      </div>
                      <StatusBadge label={lv.status} />
                    </div>
                    <p className="mt-2.5 text-xs text-[#334155]">{lv.reason}</p>
                    {lv.adminNote && (
                      <div className="mt-2.5 rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 font-mono text-[10px] text-[#475569]">
                        Admin note: {lv.adminNote}
                      </div>
                    )}
                  </div>
                ))}
                {myLeaves.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    No leave requests submitted yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== FINANCE HUB: LOANS, EMIs & INCENTIVES ===== */}
      {tab === 'finance' && (
        <FinanceHub key={financeInitialSub} mode="employee" initialSubTab={financeInitialSub} />
      )}

      {/* ===== NAME-BASED EMPLOYEE DIRECTORY ===== */}
      {tab === 'directory' && <EmployeeDirectory />}

      {/* ===== TAB 4: EXPENSE CLAIMS ===== */}
      {tab === 'expenses' && (
        <div className="space-y-5 animate-fade-up">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Submit Claim Form */}
            <form onSubmit={handleExpenseSubmit} className="cred-card-gold space-y-4 rounded-sm p-5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#0F2557]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                  Submit Expense Claim
                </h3>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Expense Title *
                </label>
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g. Client Meeting Cab"
                  className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Category
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="cred-input w-full rounded-sm px-2.5 py-2.5 text-xs"
                  >
                    <option value="Travel" className="bg-[#FFFFFF]">Travel</option>
                    <option value="Client Meeting" className="bg-[#FFFFFF]">Client Meeting</option>
                    <option value="Office Supplies" className="bg-[#FFFFFF]">Office Supplies</option>
                    <option value="Software & AI Tools" className="bg-[#FFFFFF]">Software &amp; AI Tools</option>
                    <option value="Meals" className="bg-[#FFFFFF]">Meals</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Amount (INR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="1500"
                    className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Date
                </label>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Notes
                </label>
                <input
                  type="text"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Purpose / client reference..."
                  className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                />
              </div>

              {/* Receipt Upload */}
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase text-[#64748B]">
                  Receipt Photo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleReceiptFile(e.target.files?.[0])}
                />
                <div className="flex items-center gap-3 rounded-sm border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3">
                  {expReceipt ? (
                    <img
                      src={expReceipt}
                      alt="Receipt preview"
                      className="h-14 w-12 rounded-sm border border-[#0F2557]/50 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-12 items-center justify-center rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] text-[#64748B]">
                      <Upload className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cred-btn-dark rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase"
                    >
                      {expReceipt ? 'Replace Receipt Photo' : 'Upload Receipt Image'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const demo = generateReceiptSvg(
                          expTitle || 'Vendor Invoice',
                          expCategory,
                          Number(expAmount) || 1250,
                          expDate,
                          `AW-${Math.floor(1000 + Math.random() * 8999)}`
                        )
                        setExpReceipt(demo)
                        notify('info', 'Sample Receipt Attached', 'Preview ready for submission.')
                      }}
                      className="font-mono text-[10px] text-[#0F2557] underline"
                    >
                      Or attach sample receipt
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-[0.14em]"
              >
                Submit for Reimbursement
              </button>
            </form>

            {/* Claims List */}
            <div className="cred-card rounded-sm p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                  My Expense Claims
                </h3>
                <span className="font-mono text-xs font-bold text-[#1E3A8A]">
                  Total:{' '}
                  {formatCurrency(myExpenses.reduce((s, e) => s + e.amount, 0))}
                </span>
              </div>

              <div className="space-y-3">
                {myExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex flex-wrap items-center gap-3 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => setReceiptPreview({ url: ex.receiptUrl, title: ex.title })}
                      className="group relative h-14 w-12 shrink-0 overflow-hidden rounded-sm border border-[#CBD5E1]"
                    >
                      <img src={ex.receiptUrl} alt={ex.title} className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100">
                        <Eye className="h-4 w-4 text-[#1E3A8A]" />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-bold text-[#0F172A]">{ex.title}</span>
                        <StatusBadge label={ex.status} />
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                        {ex.category} • {formatDateShort(ex.date)}
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">{ex.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg font-bold text-[#0F172A]">
                        {formatCurrency(ex.amount)}
                      </div>
                    </div>
                  </div>
                ))}
                {myExpenses.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    No expense claims yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== TAB 5: PROFILE & PAYROLL ===== */}
      {tab === 'profile' && (
        <div className="space-y-5 animate-fade-up">
          {/* Luxury ID Card */}
          <div className="cred-card-gold flex flex-col justify-between gap-5 rounded-sm p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <InitialsBadge
                name={currentEmployee.name}
                size="lg"
                accent={currentEmployee.department === 'IT' ? 'navy' : 'emerald'}
                statusDot={todayRecord?.status || 'Absent'}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={currentEmployee.department} dot={false} />
                  <span className="font-mono text-[10px] text-[#0F2557]">
                    {currentEmployee.employeeCode}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#0F172A]">
                  {currentEmployee.name}
                </h2>
                <p className="text-xs text-[#475569]">{currentEmployee.designation}</p>
                <p className="mt-1 font-mono text-[10px] text-[#64748B]">
                  +91 {currentEmployee.phone} • {currentEmployee.email}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPaySlipOpen(true)}
                className="cred-btn-gold flex items-center gap-2 rounded-sm px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider"
              >
                <Eye className="h-4 w-4" /> Preview Pay Slip
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadSalarySlipPDF(payroll, state.settings)
                  notify('success', 'PDF Salary Slip Downloaded', payroll.monthLabel)
                }}
                className="cred-btn-dark flex items-center gap-2 rounded-sm px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider"
              >
                <Download className="h-4 w-4 text-[#0F2557]" /> PDF
              </button>
            </div>
          </div>

          {/* Monthly Salary Breakdown */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="cred-card rounded-sm p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                    Monthly Payroll Computation
                  </h3>
                  <p className="font-mono text-[10px] text-[#64748B]">{payroll.monthLabel}</p>
                </div>
                <span className="font-mono text-[10px] uppercase text-[#16A34A]">
                  Auto-Calculated
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between rounded-sm bg-[#F8FAFC] px-3 py-2">
                  <span className="text-[#475569]">Base Salary ({payroll.workingDays} work days)</span>
                  <span className="font-mono font-bold text-[#0F172A]">
                    {formatCurrency(currentEmployee.baseSalary)}
                  </span>
                </div>
                <div className="flex justify-between rounded-sm bg-[#F8FAFC] px-3 py-2">
                  <span className="text-[#475569]">
                    {currentEmployee.department} Incentives &amp; Daily Bonus
                  </span>
                  <span className="font-mono font-bold text-[#16A34A]">
                    +{formatCurrency(payroll.incentivesTotal)}
                  </span>
                </div>
                <div className="flex justify-between rounded-sm bg-[#F8FAFC] px-3 py-2">
                  <span className="text-[#475569]">
                    Late-Mark Deduction ({payroll.lateMarks} late marks)
                  </span>
                  <span className="font-mono font-bold text-[#D97706]">
                    -{formatCurrency(payroll.lateDeduction)}
                  </span>
                </div>
                <div className="flex justify-between rounded-sm bg-[#F8FAFC] px-3 py-2">
                  <span className="text-[#475569]">
                    Half-Day &amp; Unpaid Absence ({payroll.halfDays} HD / {payroll.unpaidAbsentDays} Abs)
                  </span>
                  <span className="font-mono font-bold text-[#DC2626]">
                    -{formatCurrency(payroll.halfDayDeduction + payroll.unpaidLeaveDeduction)}
                  </span>
                </div>
                {payroll.activeEmiLines.map((line) => (
                  <div key={line.loanId} className="flex justify-between rounded-sm bg-[#FEF2F2] px-3 py-2">
                    <span className="text-[#7F1D1D]">{line.label}</span>
                    <span className="font-mono font-bold text-[#B91C1C]">
                      -{formatCurrency(line.amount)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between rounded-sm bg-[#F8FAFC] px-3 py-2">
                  <span className="text-[#475569]">PF &amp; Prof. Tax Estimate (6%)</span>
                  <span className="font-mono font-bold text-[#DC2626]">
                    -{formatCurrency(payroll.pfTaxDeduction)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-sm border border-[#0F2557]/45 bg-[#EFF6FF] px-4 py-3.5">
                  <span className="font-display text-sm font-bold uppercase tracking-wider text-[#1E3A8A]">
                    Net Payable
                  </span>
                  <span className="font-display text-2xl font-bold text-[#0F172A]">
                    {formatCurrency(payroll.netPayable)}
                  </span>
                </div>
              </div>
            </div>

            {/* Incentive / Daily Earnings Tracker */}
            <div className="cred-card rounded-sm p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                    Incentive Tracker
                  </h3>
                </div>
                <span className="font-mono text-xs font-bold text-[#16A34A]">
                  +{formatCurrency(payroll.incentivesTotal)}
                </span>
              </div>
              <div className="space-y-2.5">
                {myIncentives.map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">{inc.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                          {inc.metricValue} • {inc.type}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#16A34A]">
                        +{formatCurrency(inc.amount)}
                      </span>
                    </div>
                  </div>
                ))}
                {myIncentives.length === 0 && (
                  <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
                    <Award className="mx-auto h-6 w-6 text-[#94A3B8]" />
                    <p className="mt-2 text-xs text-[#64748B]">
                      No incentives logged yet this cycle.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={logout}
                className="cred-btn-dark mt-5 flex w-full items-center justify-center gap-2 rounded-sm py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#B91C1C]"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== MOBILE 5-TAB BOTTOM NAVIGATION (with More Sheet) ===== */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#CBD5E1] bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-lg lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {[
            { id: 'home' as const, label: 'Home', icon: <Home className="h-5 w-5" /> },
            { id: 'attendance' as const, label: 'Attend', icon: <MapPin className="h-5 w-5" /> },
            { id: 'finance' as const, label: 'Finance', icon: <Landmark className="h-5 w-5" /> },
            { id: 'leave' as const, label: 'Leave', icon: <CalendarDays className="h-5 w-5" /> },
          ].map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-sm py-2 transition ${
                  active ? 'text-[#0F2557]' : 'text-[#64748B] hover:text-[#334155]'
                }`}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 bg-[#0F2557]" />}
                {item.icon}
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider">
                  {item.label}
                </span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-sm py-2 transition ${
              tab === 'expenses' || tab === 'directory' || tab === 'profile'
                ? 'text-[#0F2557]'
                : 'text-[#64748B] hover:text-[#334155]'
            }`}
          >
            {(tab === 'expenses' || tab === 'directory' || tab === 'profile') && (
              <span className="absolute top-0 h-0.5 w-8 bg-[#0F2557]" />
            )}
            <MoreHorizontal className="h-5 w-5" />
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider">More</span>
          </button>
        </div>
      </nav>

      <ModalShell
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More Modules"
        subtitle="Expenses, Team Directory & Salary Slips"
        maxWidth="max-w-sm"
      >
        <div className="grid grid-cols-1 gap-2.5">
          {[
            { id: 'expenses' as const, label: 'Expense Claims & Receipts', icon: <Receipt className="h-4 w-4 text-[#B45309]" /> },
            { id: 'directory' as const, label: 'Employee Directory (Profiles)', icon: <Users className="h-4 w-4 text-[#0F2557]" /> },
            { id: 'profile' as const, label: 'My Profile & PDF Pay Slip', icon: <Wallet className="h-4 w-4 text-[#15803D]" /> },
          ].map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setTab(entry.id)
                setMoreOpen(false)
              }}
              className="cred-btn-dark flex items-center gap-3 rounded-sm px-4 py-3 text-left font-display text-xs font-bold uppercase tracking-wider"
            >
              {entry.icon} {entry.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false)
              logout()
            }}
            className="flex items-center justify-center gap-2 rounded-sm border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-[#B91C1C]"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </ModalShell>

      {/* Modals */}
      <SelfieModal
        open={selfieMode !== null}
        onClose={() => setSelfieMode(null)}
        onCapture={handleSelfieConfirmed}
        employeeName={currentEmployee.name}
        mode={selfieMode || 'CHECK-IN'}
        coordsLabel={`${effectiveCoords.lat.toFixed(4)}, ${effectiveCoords.lng.toFixed(4)}`}
        distanceMeters={effectiveDistance}
      />

      <ModalShell
        open={Boolean(inspectSelfie)}
        onClose={() => setInspectSelfie(null)}
        title={inspectSelfie?.label || 'Selfie Proof'}
        subtitle={inspectSelfie?.meta}
        maxWidth="max-w-sm"
      >
        {inspectSelfie && (
          <div className="space-y-3">
            <img
              src={inspectSelfie.url}
              alt="Verified attendance selfie"
              className="w-full rounded-sm border border-[#0F2557]/40 object-cover"
            />
            <div className="flex items-center justify-center gap-2 font-mono text-[10px] text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Verified Biometric Timestamp &amp; Geo-Fence
            </div>
          </div>
        )}
      </ModalShell>

      <GeoPinModal
        open={Boolean(geoPinTarget)}
        onClose={() => setGeoPinTarget(null)}
        employeeName={currentEmployee.name}
        punch={geoPinTarget?.punch}
        label={geoPinTarget?.label || 'Check-In'}
        settings={state.settings}
      />

      <ModalShell
        open={Boolean(receiptPreview)}
        onClose={() => setReceiptPreview(null)}
        title={receiptPreview?.title || 'Receipt'}
        maxWidth="max-w-sm"
      >
        {receiptPreview && (
          <img
            src={receiptPreview.url}
            alt="Expense receipt"
            className="w-full rounded-sm border border-[#CBD5E1]"
          />
        )}
      </ModalShell>

      <PaySlipModal
        open={paySlipOpen}
        onClose={() => setPaySlipOpen(false)}
        payroll={payroll}
        settings={state.settings}
        onDownloaded={() => notify('success', 'PDF Salary Slip Saved', payroll.monthLabel)}
      />
    </div>
  )
}
