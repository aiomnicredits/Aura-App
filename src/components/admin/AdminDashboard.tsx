import React, { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  Award,
  BarChart3,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  MapPin,
  Navigation,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { OFFICE_PRESETS } from '../../data/mockData'
import type {
  AttendanceStatus,
  Department,
  PayrollSummary,
  PunchMeta,
} from '../../types'
import {
  formatCurrency,
  formatDateShort,
  formatHours,
  getOffsetDateISO,
  getTodayISO,
} from '../../utils/calculations'
import {
  downloadAttendanceReport,
  downloadExpenseReport,
  downloadLeaveReport,
  downloadPayrollReport,
  downloadSalarySlipPDF,
} from '../../utils/exports'
import { EmployeeDirectory } from '../directory/EmployeeDirectory'
import { FinanceHub } from '../finance/FinanceHub'
import { GeoPinModal } from '../attendance/GeoPinModal'
import { PaySlipModal } from '../payroll/PaySlipModal'
import { ModalShell, StatusBadge } from '../ui/Primitives'

type AdminSection =
  | 'overview'
  | 'directory'
  | 'attendance'
  | 'leaves'
  | 'loans'
  | 'incentives'
  | 'payroll'
  | 'expenses'
  | 'settings'
  | 'reports'

export const AdminDashboard: React.FC = () => {
  const {
    state,
    payrollByEmployeeId,
    reviewLeave,
    reviewExpense,
    addIncentive,
    addEmployee,
    updateSettings,
    resetDemoData,
    notify,
  } = useApp()

  const [section, setSection] = useState<AdminSection>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [deptFilter, setDeptFilter] = useState<'ALL' | Department>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL')
  const [dateFilter, setDateFilter] = useState<string>(getTodayISO())

  // Modals
  const [selfieModal, setSelfieModal] = useState<{ url: string; name: string; meta: string } | null>(null)
  const [geoPinModal, setGeoPinModal] = useState<{
    name: string
    punch: PunchMeta
    label: string
  } | null>(null)
  const [receiptModal, setReceiptModal] = useState<{ url: string; title: string; amount: number } | null>(null)
  const [slipPayroll, setSlipPayroll] = useState<PayrollSummary | null>(null)
  const [addStaffOpen, setAddStaffOpen] = useState(false)
  const [addIncOpen, setAddIncOpen] = useState(false)

  // Add Staff form
  const [nsName, setNsName] = useState('')
  const [nsPhone, setNsPhone] = useState('')
  const [nsEmail, setNsEmail] = useState('')
  const [nsDept, setNsDept] = useState<Department>('IT')
  const [nsDesig, setNsDesig] = useState('')
  const [nsSalary, setNsSalary] = useState('50000')

  // Add Incentive form
  const [incEmpId, setIncEmpId] = useState(state.employees[0]?.id || '')
  const [incLabel, setIncLabel] = useState('')
  const [incMetric, setIncMetric] = useState('')
  const [incAmount, setIncAmount] = useState('2500')
  const [incType, setIncType] = useState<'Bonus' | 'Daily Target' | 'Commission'>('Bonus')

  // Settings form state (synced on save)
  const [draftLat, setDraftLat] = useState(String(state.settings.lat))
  const [draftLng, setDraftLng] = useState(String(state.settings.lng))
  const [draftRadius, setDraftRadius] = useState(state.settings.allowedRadiusMeters)
  const [draftOfficeName, setDraftOfficeName] = useState(state.settings.officeName)
  const [draftShiftStart, setDraftShiftStart] = useState(state.settings.shiftStart)
  const [draftShiftEnd, setDraftShiftEnd] = useState(state.settings.shiftEnd)
  const [draftGrace, setDraftGrace] = useState(state.settings.gracePeriodMinutes)
  const [draftHalfDay, setDraftHalfDay] = useState(state.settings.halfDayCutoffMinutes)
  const [draftLateRule, setDraftLateRule] = useState(state.settings.lateMarksPerHalfDayDeduction)

  const todayISO = getTodayISO()
  const empMap = useMemo(() => new Map(state.employees.map((e) => [e.id, e])), [state.employees])

  // Today's live KPI counts
  const todayStats = useMemo(() => {
    const todays = state.attendance.filter((a) => a.date === todayISO)
    const present = todays.filter((a) => a.status === 'Present').length
    const late = todays.filter((a) => a.status === 'Late' || a.status === 'Half-Day').length
    const onLeave = todays.filter((a) => a.status === 'On Leave').length
    const absent = todays.filter((a) => a.status === 'Absent').length
    return {
      total: state.employees.length,
      present,
      late,
      onLeave,
      absent,
      presentTotal: present + late,
    }
  }, [state.attendance, state.employees.length, todayISO])

  const pendingLeaves = useMemo(
    () => state.leaves.filter((l) => l.status === 'Pending'),
    [state.leaves]
  )
  const pendingExpenses = useMemo(
    () => state.expenses.filter((e) => e.status === 'Pending'),
    [state.expenses]
  )

  // Chart data: last 7 days attendance trend
  const weeklyChartData = useMemo(() => {
    const days = []
    for (let i = -6; i <= 0; i++) {
      const iso = getOffsetDateISO(i)
      const recs = state.attendance.filter((a) => a.date === iso)
      const dObj = new Date(`${iso}T00:00:00`)
      days.push({
        day: dObj.toLocaleDateString('en-IN', { weekday: 'short' }),
        Present: recs.filter((r) => r.status === 'Present').length,
        Late: recs.filter((r) => r.status === 'Late' || r.status === 'Half-Day').length,
        Leave: recs.filter((r) => r.status === 'On Leave').length,
        Absent: recs.filter((r) => r.status === 'Absent').length,
      })
    }
    return days
  }, [state.attendance])

  // IT vs Non-IT pie breakdown
  const deptPieData = useMemo(() => {
    const it = state.employees.filter((e) => e.department === 'IT').length
    const nonIt = state.employees.filter((e) => e.department === 'Non-IT').length
    return [
      { name: 'IT / AI Calling', value: it, color: '#0F2557' },
      { name: 'Non-IT / Ops', value: nonIt, color: '#16A34A' },
    ]
  }, [state.employees])

  // Filtered attendance log
  const filteredAttendance = useMemo(() => {
    return state.attendance.filter((rec) => {
      if (dateFilter !== 'ALL' && rec.date !== dateFilter) return false
      const emp = empMap.get(rec.employeeId)
      if (!emp) return false
      if (deptFilter !== 'ALL' && emp.department !== deptFilter) return false
      if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        if (
          !emp.name.toLowerCase().includes(q) &&
          !emp.employeeCode.toLowerCase().includes(q) &&
          !emp.designation.toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [state.attendance, dateFilter, deptFilter, statusFilter, searchQuery, empMap])

  const allPayrolls = useMemo(
    () => state.employees.map((e) => payrollByEmployeeId[e.id]).filter(Boolean),
    [state.employees, payrollByEmployeeId]
  )
  const totalPayrollOutflow = useMemo(
    () => allPayrolls.reduce((s, p) => s + p.netPayable, 0),
    [allPayrolls]
  )
  const totalIncentives = useMemo(
    () => state.incentives.filter((i) => i.status === 'Approved').reduce((s, i) => s + i.amount, 0),
    [state.incentives]
  )
  const activeLoansBalance = useMemo(
    () =>
      state.loans
        .filter((l) => l.status === 'Approved')
        .reduce((s, l) => s + l.remainingBalance, 0),
    [state.loans]
  )
  const emisDueThisMonth = useMemo(
    () => allPayrolls.reduce((s, p) => s + p.loanEmiDeduction, 0),
    [allPayrolls]
  )
  const pendingLoansCount = useMemo(
    () => state.loans.filter((l) => l.status === 'Pending').length,
    [state.loans]
  )
  const pendingIncentivesCount = useMemo(
    () => state.incentives.filter((i) => i.status === 'Pending').length,
    [state.incentives]
  )

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings({
      officeName: draftOfficeName.trim() || state.settings.officeName,
      lat: Number(draftLat) || state.settings.lat,
      lng: Number(draftLng) || state.settings.lng,
      allowedRadiusMeters: Math.max(50, Math.min(100, Number(draftRadius) || 75)),
      shiftStart: draftShiftStart,
      shiftEnd: draftShiftEnd,
      gracePeriodMinutes: Number(draftGrace) || 15,
      halfDayCutoffMinutes: Number(draftHalfDay) || 120,
      lateMarksPerHalfDayDeduction: Math.max(1, Number(draftLateRule) || 3),
    })
  }

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      notify('error', 'Geolocation Not Available', 'Enter coordinates manually or pick a hub preset.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraftLat(pos.coords.latitude.toFixed(6))
        setDraftLng(pos.coords.longitude.toFixed(6))
        notify('success', 'Current Coordinates Captured', 'Tap Save Policy to lock geo-fence.')
      },
      () => {
        notify('warning', 'Permission Denied', 'Choose a preset office hub below.')
      }
    )
  }

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nsName.trim() || nsPhone.replace(/\D/g, '').length < 10) {
      notify('error', 'Invalid Input', 'Provide full name and 10-digit phone.')
      return
    }
    addEmployee({
      name: nsName,
      phone: nsPhone,
      email: nsEmail,
      department: nsDept,
      designation: nsDesig || (nsDept === 'IT' ? 'Software Developer' : 'Telecaller'),
      baseSalary: Number(nsSalary) || 35000,
      shiftStart: state.settings.shiftStart,
      shiftEnd: state.settings.shiftEnd,
    })
    setNsName('')
    setNsPhone('')
    setNsEmail('')
    setNsDesig('')
    setAddStaffOpen(false)
  }

  const handleAddIncentive = (e: React.FormEvent) => {
    e.preventDefault()
    const emp = empMap.get(incEmpId)
    if (!emp || !incLabel.trim() || Number(incAmount) <= 0) return
    addIncentive({
      employeeId: emp.id,
      department: emp.department,
      date: getTodayISO(),
      category: incType === 'Daily Target' ? 'Daily Target Incentive' : emp.department === 'IT' ? 'Project Completion Bonus' : 'Lead Conversion Bonus',
      label: incLabel.trim(),
      metricValue: incMetric.trim() || (emp.department === 'IT' ? 'Sprint Milestone' : 'Target Achieved'),
      amount: Number(incAmount),
      type: incType,
      frequency: 'One-Time',
      status: 'Approved',
    })
    setIncLabel('')
    setIncMetric('')
    setIncAmount('2500')
    setAddIncOpen(false)
  }

  const navItems: Array<{
    id: AdminSection
    label: string
    icon: React.ReactNode
    badge?: number
  }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'directory', label: 'Directory', icon: <Users className="h-4 w-4" /> },
    { id: 'attendance', label: 'Attendance Log', icon: <ClipboardList className="h-4 w-4" /> },
    {
      id: 'leaves',
      label: 'Leave Queue',
      icon: <CalendarCheck2 className="h-4 w-4" />,
      badge: pendingLeaves.length || undefined,
    },
    {
      id: 'loans',
      label: 'Loans & EMIs',
      icon: <Landmark className="h-4 w-4" />,
      badge: pendingLoansCount || undefined,
    },
    {
      id: 'incentives',
      label: 'Incentives',
      icon: <Award className="h-4 w-4" />,
      badge: pendingIncentivesCount || undefined,
    },
    { id: 'payroll', label: 'Payroll & Slips', icon: <IndianRupee className="h-4 w-4" /> },
    {
      id: 'expenses',
      label: 'Expenses',
      icon: <Receipt className="h-4 w-4" />,
      badge: pendingExpenses.length || undefined,
    },
    { id: 'settings', label: 'Staff & Rules', icon: <Settings className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="h-4 w-4" /> },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 pb-16 pt-5 sm:px-6 lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="cred-card sticky top-20 space-y-1 rounded-sm p-3">
          <div className="px-3 pb-2 pt-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#64748B]">
            Owner Command Center
          </div>
          {navItems.map((item) => {
            const active = section === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center justify-between rounded-sm border px-3 py-2.5 text-left font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'border-[#0F2557]/60 bg-[#DBEAFE] text-[#1E3A8A]'
                    : 'border-transparent text-[#475569] hover:bg-[#EFF4FA] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-sm bg-[#D97706] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}

          <div className="mt-4 border-t border-[#E2E8F0] pt-3">
            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-[10px]">
              <div className="text-[#64748B]">ACTIVE GEO-FENCE</div>
              <div className="mt-1 font-bold text-[#1E3A8A]">
                {state.settings.allowedRadiusMeters}m Radius
              </div>
              <div className="mt-0.5 text-[#64748B]">
                {state.settings.lat.toFixed(4)}, {state.settings.lng.toFixed(4)}
              </div>
            </div>
            <button
              type="button"
              onClick={resetDemoData}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-sm border border-[#CBD5E1] py-2 font-mono text-[10px] uppercase text-[#64748B] hover:border-[#0F2557]/50 hover:text-[#1E3A8A]"
            >
              <RotateCcw className="h-3 w-3" /> Reset Demo Data
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Horizontal Nav */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {navItems.map((item) => {
          const active = section === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-sm border px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider ${
                active
                  ? 'border-[#0F2557] bg-[#DBEAFE] text-[#1E3A8A]'
                  : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#475569]'
              }`}
            >
              {item.icon}
              {item.label}
              {item.badge && (
                <span className="rounded-sm bg-[#D97706] px-1 text-[9px] text-black">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* ===== OVERVIEW ===== */}
        {section === 'overview' && (
          <div className="space-y-5 animate-fade-up">
            {/* Live Summary KPI Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {[
                { label: 'Total Staff', value: todayStats.total, sub: `${deptPieData[0].value} IT • ${deptPieData[1].value} Non-IT`, accent: 'text-[#1E3A8A]', border: 'border-[#0F2557]/40' },
                { label: 'Present Today', value: todayStats.present, sub: 'On-time verified', accent: 'text-[#16A34A]', border: 'border-[#16A34A]/40' },
                { label: 'Late Arrivals', value: todayStats.late, sub: 'Includes half-day', accent: 'text-[#D97706]', border: 'border-[#D97706]/40' },
                { label: 'On Leave', value: todayStats.onLeave, sub: 'Approved leave', accent: 'text-[#3730A3]', border: 'border-[#8B5CF6]/40' },
                { label: 'Absent', value: todayStats.absent, sub: 'No punch today', accent: 'text-[#DC2626]', border: 'border-[#DC2626]/40' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`cred-card cred-card-interactive rounded-sm border-t-2 p-4 ${kpi.border}`}
                >
                  <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                    {kpi.label}
                  </div>
                  <div className={`mt-1.5 font-display text-3xl font-bold ${kpi.accent}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[#64748B]">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* 3 New Finance KPI Cards: Loans, EMIs, Incentives */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setSection('loans')}
                className="cred-card cred-card-interactive rounded-sm border-l-4 border-l-[#DC2626] p-4 text-left"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                    Active Loans Balance
                  </span>
                  <Landmark className="h-4 w-4 text-[#DC2626]" />
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#B91C1C]">
                  {formatCurrency(activeLoansBalance)}
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                  {pendingLoansCount} pending request(s) → Manage
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSection('loans')}
                className="cred-card cred-card-interactive rounded-sm border-l-4 border-l-[#0F2557] p-4 text-left"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                    EMIs Due This Month
                  </span>
                  <IndianRupee className="h-4 w-4 text-[#0F2557]" />
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#0F2557]">
                  {formatCurrency(emisDueThisMonth)}
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                  Auto-deducted via Payroll
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSection('incentives')}
                className="cred-card cred-card-interactive rounded-sm border-l-4 border-l-[#16A34A] p-4 text-left"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                    Total Incentives Awarded (This Mo.)
                  </span>
                  <Award className="h-4 w-4 text-[#16A34A]" />
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#15803D]">
                  +{formatCurrency(totalIncentives)}
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                  {pendingIncentivesCount} pending approval(s) → View
                </div>
              </button>
            </div>

            {/* Actionable Alerts Bar */}
            {(pendingLeaves.length > 0 || pendingExpenses.length > 0) && (
              <div className="cred-card-gold flex flex-wrap items-center justify-between gap-3 rounded-sm px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                  <span className="text-[#0F172A]">
                    <strong>{pendingLeaves.length}</strong> leave approval(s) and{' '}
                    <strong>{pendingExpenses.length}</strong> expense claim(s) awaiting your review.
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSection('leaves')}
                    className="cred-btn-dark rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#1E3A8A]"
                  >
                    Review Leaves
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('expenses')}
                    className="cred-btn-dark rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#15803D]"
                  >
                    Review Claims
                  </button>
                </div>
              </div>
            )}

            {/* Analytics Charts Row */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="cred-card rounded-sm p-5 xl:col-span-8">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                      7-Day Attendance Pulse
                    </h3>
                    <p className="font-mono text-[10px] text-[#64748B]">
                      Daily Present, Late, Leave &amp; Absent breakdown
                    </p>
                  </div>
                  <StatusBadge label="LIVE SYNC" className="border-[#16A34A]/40 text-[#15803D]" />
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyChartData} barSize={24}>
                      <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #0F2557',
                          borderRadius: '4px',
                          fontSize: '12px',
                          color: '#0F172A',
                        }}
                      />
                      <Bar dataKey="Present" stackId="a" fill="#16A34A" isAnimationActive={false} />
                      <Bar dataKey="Late" stackId="a" fill="#D97706" isAnimationActive={false} />
                      <Bar dataKey="Leave" stackId="a" fill="#6366F1" isAnimationActive={false} />
                      <Bar dataKey="Absent" stackId="a" fill="#DC2626" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="cred-card flex flex-col justify-between rounded-sm p-5 xl:col-span-4">
                <div>
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                    Workforce Split
                  </h3>
                  <p className="font-mono text-[10px] text-[#64748B]">
                    IT (Dev / AI Calling) vs Non-IT (Telecallers / Editors)
                  </p>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deptPieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={70}
                        stroke="#FFFFFF"
                        strokeWidth={3}
                        isAnimationActive={false}
                      >
                        {deptPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          fontSize: '12px',
                          color: '#0F172A',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#334155]">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#0F2557]" /> Monthly Net Payroll
                    </span>
                    <span className="font-mono font-bold text-[#1E3A8A]">
                      {formatCurrency(totalPayrollOutflow)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#334155]">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#16A34A]" /> Total Incentives
                    </span>
                    <span className="font-mono font-bold text-[#15803D]">
                      {formatCurrency(totalIncentives)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Quick Log Snapshot */}
            <div className="cred-card overflow-hidden rounded-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
                  Today&apos;s Live Attendance Log
                </h3>
                <button
                  type="button"
                  onClick={() => setSection('attendance')}
                  className="font-mono text-[10px] font-bold uppercase text-[#0F2557] hover:underline"
                >
                  Open Full Log →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Employee</th>
                      <th className="px-4 py-2.5">Dept</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">In / Out</th>
                      <th className="px-4 py-2.5">Hours</th>
                      <th className="px-4 py-2.5 text-right">Selfie &amp; GPS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {state.attendance
                      .filter((r) => r.date === todayISO)
                      .slice(0, 6)
                      .map((rec) => {
                        const emp = empMap.get(rec.employeeId)
                        if (!emp) return null
                        return (
                          <tr key={rec.id} className="hover:bg-[#EFF4FA]">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#0F172A]">{emp.name}</div>
                              <div className="font-mono text-[10px] text-[#64748B]">
                                {emp.designation}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge label={emp.department} dot={false} />
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge label={rec.status} />
                            </td>
                            <td className="px-4 py-3 font-mono text-[#475569]">
                              {rec.checkIn?.timeDisplay || '—'} / {rec.checkOut?.timeDisplay || '—'}
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-[#0F172A]">
                              {formatHours(rec.workingMinutes)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {rec.checkIn ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelfieModal({
                                        url: rec.checkIn!.selfieUrl,
                                        name: emp.name,
                                        meta: `Check-In ${rec.checkIn!.timeDisplay} • ${rec.checkIn!.distanceMeters}m`,
                                      })
                                    }
                                    className="h-8 w-8 overflow-hidden rounded-sm border border-[#0F2557]/60"
                                  >
                                    <img
                                      src={rec.checkIn.selfieUrl}
                                      alt={emp.name}
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setGeoPinModal({
                                        name: emp.name,
                                        punch: rec.checkIn!,
                                        label: 'Check-In',
                                      })
                                    }
                                    className="rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] p-1.5 text-[#0F2557] hover:border-[#0F2557]"
                                  >
                                    <MapPin className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== ATTENDANCE LOG TABLE ===== */}
        {section === 'attendance' && (
          <div className="space-y-4 animate-fade-up">
            <div className="cred-card flex flex-wrap items-center gap-3 rounded-sm p-4">
              <div className="relative min-w-[200px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff name, code, role..."
                  className="cred-input w-full rounded-sm py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as 'ALL' | Department)}
                className="cred-input rounded-sm px-3 py-2 font-mono text-[11px]"
              >
                <option value="ALL" className="bg-[#FFFFFF]">All Depts</option>
                <option value="IT" className="bg-[#FFFFFF]">IT Staff</option>
                <option value="Non-IT" className="bg-[#FFFFFF]">Non-IT Staff</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)}
                className="cred-input rounded-sm px-3 py-2 font-mono text-[11px]"
              >
                <option value="ALL" className="bg-[#FFFFFF]">All Status</option>
                <option value="Present" className="bg-[#FFFFFF]">Present</option>
                <option value="Late" className="bg-[#FFFFFF]">Late</option>
                <option value="Half-Day" className="bg-[#FFFFFF]">Half-Day</option>
                <option value="On Leave" className="bg-[#FFFFFF]">On Leave</option>
                <option value="Absent" className="bg-[#FFFFFF]">Absent</option>
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="cred-input rounded-sm px-3 py-2 font-mono text-[11px]"
              >
                <option value={todayISO} className="bg-[#FFFFFF]">Today ({formatDateShort(todayISO)})</option>
                <option value="ALL" className="bg-[#FFFFFF]">All 7 Days</option>
                {Array.from({ length: 6 }, (_, i) => getOffsetDateISO(-(i + 1))).map((d) => (
                  <option key={d} value={d} className="bg-[#FFFFFF]">
                    {formatDateShort(d)}
                  </option>
                ))}
              </select>
            </div>

            <div className="cred-card overflow-hidden rounded-sm">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
                  Attendance Records ({filteredAttendance.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadAttendanceReport('csv', filteredAttendance, state.employees, state.settings)
                  }
                  className="cred-btn-dark flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#1E3A8A]"
                >
                  <Download className="h-3 w-3" /> Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Employee</th>
                      <th className="px-4 py-2.5">Dept</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Check-In</th>
                      <th className="px-4 py-2.5">Check-Out</th>
                      <th className="px-4 py-2.5">Hours</th>
                      <th className="px-4 py-2.5">Selfie</th>
                      <th className="px-4 py-2.5 text-right">GPS Pin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredAttendance.map((rec) => {
                      const emp = empMap.get(rec.employeeId)
                      if (!emp) return null
                      return (
                        <tr key={rec.id} className="hover:bg-[#EFF4FA]">
                          <td className="px-4 py-3 font-mono text-[#475569]">
                            {formatDateShort(rec.date)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A]">{emp.name}</div>
                            <div className="font-mono text-[10px] text-[#64748B]">
                              {emp.employeeCode}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge label={emp.department} dot={false} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge label={rec.status} />
                            {rec.lateByMinutes > 0 && rec.status !== 'Present' && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#D97706]">
                                +{rec.lateByMinutes}m
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#334155]">
                            {rec.checkIn?.timeDisplay || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#334155]">
                            {rec.checkOut?.timeDisplay || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-[#0F172A]">
                            {formatHours(rec.workingMinutes)}
                          </td>
                          <td className="px-4 py-3">
                            {rec.checkIn ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelfieModal({
                                    url: rec.checkIn!.selfieUrl,
                                    name: emp.name,
                                    meta: `${formatDateShort(rec.date)} • ${rec.checkIn!.timeDisplay} • ${rec.checkIn!.distanceMeters}m`,
                                  })
                                }
                                className="h-9 w-9 overflow-hidden rounded-sm border border-[#0F2557]/60 transition hover:scale-105"
                                title="Inspect selfie"
                              >
                                <img
                                  src={rec.checkIn.selfieUrl}
                                  alt="selfie"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {rec.checkIn ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setGeoPinModal({
                                    name: emp.name,
                                    punch: rec.checkIn!,
                                    label: 'Check-In',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#0F2557] hover:border-[#0F2557]"
                              >
                                <MapPin className="h-3 w-3" /> {rec.checkIn.distanceMeters}m
                              </button>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== LEAVE APPROVAL QUEUE ===== */}
        {section === 'leaves' && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#0F172A]">
                  Leave Approval Queue
                </h2>
                <p className="font-mono text-[11px] text-[#64748B]">
                  One-tap Approve or Reject — syncs balances &amp; payroll immediately.
                </p>
              </div>
              <StatusBadge label={`${pendingLeaves.length} Pending`} className="border-[#D97706]/50 text-[#B45309]" />
            </div>

            <div className="space-y-3">
              {state.leaves.map((lv) => {
                const emp = empMap.get(lv.employeeId)
                if (!emp) return null
                return (
                  <div
                    key={lv.id}
                    className={`cred-card rounded-sm p-4 sm:p-5 ${
                      lv.status === 'Pending' ? 'border-l-2 border-l-[#D97706]' : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3.5">
                        <img
                          src={emp.avatarUrl}
                          alt={emp.name}
                          className="h-11 w-11 rounded-sm border border-[#CBD5E1] object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[#0F172A]">
                              {emp.name}
                            </span>
                            <StatusBadge label={emp.department} dot={false} />
                            <StatusBadge label={lv.status} />
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#0F2557]">
                            {lv.type} Leave • {lv.days} day{lv.days > 1 ? 's' : ''} ({formatDateShort(lv.startDate)} → {formatDateShort(lv.endDate)})
                          </div>
                          <p className="mt-1.5 text-xs text-[#334155]">{lv.reason}</p>
                        </div>
                      </div>

                      {lv.status === 'Pending' ? (
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => reviewLeave(lv.id, 'Approved')}
                            className="flex items-center gap-1.5 rounded-sm border border-[#16A34A] bg-[#16A34A] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white shadow-[0_3px_0_#14532D] hover:brightness-105"
                          >
                            <Check className="h-4 w-4" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewLeave(lv.id, 'Rejected')}
                            className="flex items-center gap-1.5 rounded-sm border border-[#DC2626]/60 bg-[#FEE2E2] px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#B91C1C] hover:bg-[#FECACA]"
                          >
                            <X className="h-4 w-4" /> Reject
                          </button>
                        </div>
                      ) : (
                        <div className="font-mono text-[10px] text-[#64748B]">
                          Reviewed by {lv.reviewedBy || 'Admin'}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ===== PAYROLL & INCENTIVES ===== */}
        {section === 'payroll' && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#0F172A]">
                  Automated Payroll Register
                </h2>
                <p className="font-mono text-[11px] text-[#64748B]">
                  Net outflow: <strong className="text-[#1E3A8A]">{formatCurrency(totalPayrollOutflow)}</strong> • Incentives: <strong className="text-[#16A34A]">{formatCurrency(totalIncentives)}</strong>
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAddIncOpen(true)}
                  className="cred-btn-dark flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-display text-xs font-bold uppercase text-[#16A34A]"
                >
                  <Plus className="h-4 w-4" /> Add Incentive
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadPayrollReport('pdf', allPayrolls, state.incentives, state.settings)
                  }
                  className="cred-btn-gold flex items-center gap-1.5 rounded-sm px-4 py-2 font-display text-xs font-bold uppercase"
                >
                  <Download className="h-4 w-4" /> Export PDF
                </button>
              </div>
            </div>

            <div className="cred-card overflow-hidden rounded-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] uppercase text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Dept</th>
                      <th className="px-4 py-3">Base</th>
                      <th className="px-4 py-3">Incentives</th>
                      <th className="px-4 py-3">Att. Summary</th>
                      <th className="px-4 py-3">Loan EMI</th>
                      <th className="px-4 py-3">Deductions</th>
                      <th className="px-4 py-3">Net Payable</th>
                      <th className="px-4 py-3 text-right">Pay Slip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {allPayrolls.map((p) => (
                      <tr key={p.employee.id} className="hover:bg-[#EFF4FA]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0F172A]">{p.employee.name}</div>
                          <div className="font-mono text-[10px] text-[#64748B]">
                            {p.employee.employeeCode}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge label={p.employee.department} dot={false} />
                        </td>
                        <td className="px-4 py-3 font-mono text-[#334155]">
                          {formatCurrency(p.employee.baseSalary)}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#16A34A]">
                          +{formatCurrency(p.incentivesTotal)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[10.5px] text-[#475569]">
                          P:{p.presentDays} • L:{p.lateMarks} • HD:{p.halfDays} • A:{p.unpaidAbsentDays}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#B91C1C]">
                          {p.loanEmiDeduction > 0 ? `-${formatCurrency(p.loanEmiDeduction)}` : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#B91C1C]">
                          -{formatCurrency(p.totalDeductions)}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm font-bold text-[#1E3A8A]">
                          {formatCurrency(p.netPayable)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSlipPayroll(p)}
                              className="rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] p-1.5 text-[#0F172A] hover:border-[#0F2557]"
                              title="Preview Pay Slip"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                downloadSalarySlipPDF(p, state.settings)
                                notify('success', 'PDF Downloaded', p.employee.name)
                              }}
                              className="rounded-sm border border-[#0F2557]/50 bg-[#EFF6FF] p-1.5 text-[#1E3A8A] hover:bg-[#0F2557]/25"
                              title="Download PDF"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== EMPLOYEE DIRECTORY ===== */}
        {section === 'directory' && <EmployeeDirectory />}

        {/* ===== LOANS & EMIs ===== */}
        {section === 'loans' && <FinanceHub key="admin-loans" mode="admin" initialSubTab="loans" />}

        {/* ===== INCENTIVES ===== */}
        {section === 'incentives' && <FinanceHub key="admin-inc" mode="admin" initialSubTab="incentives" />}

        {/* ===== EXPENSES ===== */}
        {section === 'expenses' && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#0F172A]">
                  Expense Claims &amp; Reimbursements
                </h2>
                <p className="font-mono text-[11px] text-[#64748B]">
                  Inspect uploaded receipts and approve or mark claims as Reimbursed.
                </p>
              </div>
              <StatusBadge
                label={`Total ${formatCurrency(state.expenses.reduce((s, e) => s + e.amount, 0))}`}
                dot={false}
                className="border-[#0F2557]/40 text-[#1E3A8A]"
              />
            </div>

            <div className="space-y-3">
              {state.expenses.map((ex) => {
                const emp = empMap.get(ex.employeeId)
                if (!emp) return null
                return (
                  <div key={ex.id} className="cred-card flex flex-wrap items-center gap-4 rounded-sm p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setReceiptModal({ url: ex.receiptUrl, title: ex.title, amount: ex.amount })
                      }
                      className="group relative h-16 w-14 shrink-0 overflow-hidden rounded-sm border border-[#0F2557]/50"
                    >
                      <img src={ex.receiptUrl} alt={ex.title} className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition group-hover:opacity-100">
                        <Eye className="h-4 w-4 text-[#1E3A8A]" />
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#0F172A]">
                          {ex.title}
                        </span>
                        <StatusBadge label={ex.status} />
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                        {emp.name} ({emp.department}) • {ex.category} • {formatDateShort(ex.date)}
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">{ex.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="font-display text-xl font-bold text-[#0F172A]">
                        {formatCurrency(ex.amount)}
                      </div>
                      <div className="flex gap-1.5">
                        {ex.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => reviewExpense(ex.id, 'Approved')}
                              className="rounded-sm bg-[#16A34A] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewExpense(ex.id, 'Rejected')}
                              className="rounded-sm border border-[#DC2626]/60 bg-[#FEE2E2] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#B91C1C]"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {ex.status === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => reviewExpense(ex.id, 'Reimbursed')}
                            className="cred-btn-gold rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase"
                          >
                            Mark Reimbursed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ===== STAFF DIRECTORY & GEO-FENCE RULES ===== */}
        {section === 'settings' && (
          <div className="grid grid-cols-1 gap-5 animate-fade-up xl:grid-cols-12">
            {/* Office GPS & Rule Engine */}
            <form onSubmit={handleSaveSettings} className="cred-card-gold space-y-4 rounded-sm p-5 xl:col-span-5">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#0F2557]" />
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                  Office Geo-Fence &amp; Shift Policy
                </h3>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Office Hub Name
                </label>
                <input
                  type="text"
                  value={draftOfficeName}
                  onChange={(e) => setDraftOfficeName(e.target.value)}
                  className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Latitude
                  </label>
                  <input
                    type="text"
                    value={draftLat}
                    onChange={(e) => setDraftLat(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Longitude
                  </label>
                  <input
                    type="text"
                    value={draftLng}
                    onChange={(e) => setDraftLng(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {OFFICE_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setDraftOfficeName(`AuraWorks — ${p.name}`)
                      setDraftLat(String(p.lat))
                      setDraftLng(String(p.lng))
                    }}
                    className="rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-mono text-[9.5px] text-[#475569] hover:border-[#0F2557] hover:text-[#1E3A8A]"
                  >
                    {p.name.split(' ')[0]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  className="flex items-center gap-1 rounded-sm border border-[#16A34A]/50 bg-[#DCFCE7] px-2.5 py-1 font-mono text-[9.5px] font-bold text-[#15803D]"
                >
                  <Navigation className="h-3 w-3" /> My GPS
                </button>
              </div>

              <div>
                <div className="mb-1 flex justify-between font-mono text-[10px]">
                  <span className="uppercase text-[#64748B]">Allowed Radius (50m – 100m)</span>
                  <span className="font-bold text-[#1E3A8A]">{draftRadius}m</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={draftRadius}
                  onChange={(e) => setDraftRadius(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-sm bg-[#2A3B5C] accent-[#0F2557]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Shift Start
                  </label>
                  <input
                    type="time"
                    value={draftShiftStart}
                    onChange={(e) => setDraftShiftStart(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Shift End
                  </label>
                  <input
                    type="time"
                    value={draftShiftEnd}
                    onChange={(e) => setDraftShiftEnd(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Grace (mins)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={draftGrace}
                    onChange={(e) => setDraftGrace(Number(e.target.value))}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Half-Day Cutoff (m)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={300}
                    value={draftHalfDay}
                    onChange={(e) => setDraftHalfDay(Number(e.target.value))}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Late Marks per 0.5-Day Salary Cut
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={draftLateRule}
                  onChange={(e) => setDraftLateRule(Number(e.target.value))}
                  className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-[0.14em]"
              >
                Save Geo-Fence &amp; Rules
              </button>
            </form>

            {/* Staff Directory */}
            <div className="cred-card rounded-sm p-5 xl:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                    Staff Roster ({state.employees.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAddStaffOpen(true)}
                  className="cred-btn-gold flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-display text-xs font-bold uppercase"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Add Staff
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {state.employees.map((emp) => (
                  <div
                    key={emp.id}
                    className="flex items-center gap-3 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={emp.avatarUrl}
                        alt={emp.name}
                        className="h-11 w-11 rounded-sm border border-[#CBD5E1] object-cover"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                          emp.active ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                        }`}
                        title={emp.active ? 'Active' : 'Inactive'}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[#0F172A]">{emp.name}</span>
                        <StatusBadge label={emp.department} dot={false} />
                        <StatusBadge label={emp.active ? 'Active' : 'Absent'} />
                      </div>
                      <p className="truncate text-[11px] text-[#64748B]">{emp.designation}</p>
                      <p className="font-mono text-[10px] text-[#0F2557]">
                        {formatCurrency(emp.baseSalary)}/mo • {emp.employeeCode}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== REPORTS EXPORT CENTER ===== */}
        {section === 'reports' && (
          <div className="space-y-4 animate-fade-up">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#0F172A]">
                Reports &amp; Export Center
              </h2>
              <p className="font-mono text-[11px] text-[#64748B]">
                One-click downloadable CSV spreadsheets and executive PDF reports.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                {
                  title: 'Monthly Attendance Report',
                  desc: `${state.attendance.length} logs with Check-In/Out, GPS distance & late marks.`,
                  icon: <ClipboardList className="h-5 w-5 text-[#16A34A]" />,
                  onCsv: () => {
                    downloadAttendanceReport('csv', state.attendance, state.employees, state.settings)
                    notify('success', 'CSV Exported', 'Attendance report downloaded.')
                  },
                  onPdf: () => {
                    downloadAttendanceReport('pdf', state.attendance, state.employees, state.settings)
                    notify('success', 'PDF Exported', 'Attendance report downloaded.')
                  },
                },
                {
                  title: 'Leave Management Report',
                  desc: `${state.leaves.length} requests across Casual, Sick & Emergency categories.`,
                  icon: <CalendarCheck2 className="h-5 w-5 text-[#3730A3]" />,
                  onCsv: () => {
                    downloadLeaveReport('csv', state.leaves, state.employees, state.settings)
                    notify('success', 'CSV Exported', 'Leave report downloaded.')
                  },
                  onPdf: () => {
                    downloadLeaveReport('pdf', state.leaves, state.employees, state.settings)
                    notify('success', 'PDF Exported', 'Leave report downloaded.')
                  },
                },
                {
                  title: 'Expense & Reimbursement Report',
                  desc: `${state.expenses.length} claims totaling ${formatCurrency(state.expenses.reduce((s, e) => s + e.amount, 0))}.`,
                  icon: <Receipt className="h-5 w-5 text-[#D97706]" />,
                  onCsv: () => {
                    downloadExpenseReport('csv', state.expenses, state.employees, state.settings)
                    notify('success', 'CSV Exported', 'Expense report downloaded.')
                  },
                  onPdf: () => {
                    downloadExpenseReport('pdf', state.expenses, state.employees, state.settings)
                    notify('success', 'PDF Exported', 'Expense report downloaded.')
                  },
                },
                {
                  title: 'Monthly Payroll Register',
                  desc: `Full salary breakdown for ${state.employees.length} staff • Net ${formatCurrency(totalPayrollOutflow)}.`,
                  icon: <IndianRupee className="h-5 w-5 text-[#0F2557]" />,
                  onCsv: () => {
                    downloadPayrollReport('csv', allPayrolls, state.incentives, state.settings)
                    notify('success', 'CSV Exported', 'Payroll register downloaded.')
                  },
                  onPdf: () => {
                    downloadPayrollReport('pdf', allPayrolls, state.incentives, state.settings)
                    notify('success', 'PDF Exported', 'Payroll register downloaded.')
                  },
                },
              ].map((rep) => (
                <div key={rep.title} className="cred-card cred-card-interactive flex flex-col justify-between gap-4 rounded-sm p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#CBD5E1] bg-[#F8FAFC]">
                      {rep.icon}
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#0F172A]">
                        {rep.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#475569]">{rep.desc}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={rep.onCsv}
                      className="cred-btn-dark flex items-center justify-center gap-2 rounded-sm py-2.5 font-mono text-[10px] font-bold uppercase text-[#15803D]"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={rep.onPdf}
                      className="cred-btn-gold flex items-center justify-center gap-2 rounded-sm py-2.5 font-mono text-[10px] font-bold uppercase"
                    >
                      <FileText className="h-3.5 w-3.5" /> Export PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ===== ADMIN MODALS ===== */}
      <ModalShell
        open={Boolean(selfieModal)}
        onClose={() => setSelfieModal(null)}
        title={selfieModal ? `${selfieModal.name} — Selfie Verification` : ''}
        subtitle={selfieModal?.meta}
        maxWidth="max-w-sm"
      >
        {selfieModal && (
          <div className="space-y-3">
            <img
              src={selfieModal.url}
              alt="Employee selfie"
              className="w-full rounded-sm border border-[#0F2557]/45 object-cover"
            />
            <div className="flex items-center justify-center gap-2 font-mono text-[10px] text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Watermarked Face-ID + GPS Proof
            </div>
          </div>
        )}
      </ModalShell>

      <GeoPinModal
        open={Boolean(geoPinModal)}
        onClose={() => setGeoPinModal(null)}
        employeeName={geoPinModal?.name || ''}
        punch={geoPinModal?.punch}
        label={geoPinModal?.label || 'Check-In'}
        settings={state.settings}
      />

      <ModalShell
        open={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title={receiptModal?.title || 'Expense Receipt'}
        subtitle={receiptModal ? formatCurrency(receiptModal.amount) : undefined}
        maxWidth="max-w-sm"
      >
        {receiptModal && (
          <img
            src={receiptModal.url}
            alt="Receipt"
            className="w-full rounded-sm border border-[#CBD5E1]"
          />
        )}
      </ModalShell>

      <PaySlipModal
        open={Boolean(slipPayroll)}
        onClose={() => setSlipPayroll(null)}
        payroll={slipPayroll}
        settings={state.settings}
        onDownloaded={() => notify('success', 'PDF Salary Slip Saved')}
      />

      <ModalShell
        open={addStaffOpen}
        onClose={() => setAddStaffOpen(false)}
        title="Add New Staff Member"
        subtitle="Onboard IT or Non-IT team member to AuraWorks"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddStaff} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={nsName}
            onChange={(e) => setNsName(e.target.value)}
            className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="tel"
              required
              maxLength={10}
              placeholder="10-digit Phone"
              value={nsPhone}
              onChange={(e) => setNsPhone(e.target.value.replace(/\D/g, ''))}
              className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
            />
            <select
              value={nsDept}
              onChange={(e) => setNsDept(e.target.value as Department)}
              className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
            >
              <option value="IT" className="bg-[#FFFFFF]">IT Staff</option>
              <option value="Non-IT" className="bg-[#FFFFFF]">Non-IT Staff</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Designation (e.g. AI Calling Dev / Video Editor)"
            value={nsDesig}
            onChange={(e) => setNsDesig(e.target.value)}
            className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              placeholder="Email"
              value={nsEmail}
              onChange={(e) => setNsEmail(e.target.value)}
              className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
            />
            <input
              type="number"
              required
              min={10000}
              step={1000}
              placeholder="Base Salary (INR)"
              value={nsSalary}
              onChange={(e) => setNsSalary(e.target.value)}
              className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
            />
          </div>
          <button
            type="submit"
            className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
          >
            Add to Roster
          </button>
        </form>
      </ModalShell>

      <ModalShell
        open={addIncOpen}
        onClose={() => setAddIncOpen(false)}
        title="Credit Staff Incentive"
        subtitle="Add IT sprint bonus or Non-IT telecaller / editor commission"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddIncentive} className="space-y-3">
          <select
            value={incEmpId}
            onChange={(e) => setIncEmpId(e.target.value)}
            className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
          >
            {state.employees.map((e) => (
              <option key={e.id} value={e.id} className="bg-[#FFFFFF]">
                {e.name} ({e.department})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Milestone / Reason (e.g. 15 Calls Closed)"
            value={incLabel}
            onChange={(e) => setIncLabel(e.target.value)}
            className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Metric (e.g. 15 Bookings)"
              value={incMetric}
              onChange={(e) => setIncMetric(e.target.value)}
              className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
            />
            <input
              type="number"
              required
              min={100}
              value={incAmount}
              onChange={(e) => setIncAmount(e.target.value)}
              className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
            />
          </div>
          <select
            value={incType}
            onChange={(e) => setIncType(e.target.value as 'Bonus' | 'Daily Target' | 'Commission')}
            className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
          >
            <option value="Bonus" className="bg-[#FFFFFF]">Bonus</option>
            <option value="Daily Target" className="bg-[#FFFFFF]">Daily Target</option>
            <option value="Commission" className="bg-[#FFFFFF]">Commission</option>
          </select>
          <button
            type="submit"
            className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
          >
            Credit Incentive to Payroll
          </button>
        </form>
      </ModalShell>
    </div>
  )
}
