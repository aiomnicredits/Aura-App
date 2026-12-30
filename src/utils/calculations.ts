import type {
  ActiveEmiLine,
  AttendanceRecord,
  AttendanceStatus,
  EmiInstallment,
  Employee,
  ExpenseClaim,
  IncentiveEntry,
  LeaveRequest,
  LoanRecord,
  OfficeSettings,
  PayrollSummary,
} from '../types'

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function addMonthsToKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, (m || 1) - 1 + delta, 1)
  return getCurrentMonthKey(d)
}

export function formatMonthKeyLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, (m || 1) - 1, 1)
  if (Number.isNaN(d.getTime())) return monthKey
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

export function getOffsetDateISO(daysOffset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function formatTime12(date: Date): string {
  return date
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase()
}

export function formatTimeWithSeconds(date: Date): string {
  return date
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
    .toUpperCase()
}

export function formatDateShort(isoDate: string): string {
  const d = new Date(isoDate + (isoDate.length === 10 ? 'T00:00:00' : ''))
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatMonthLabel(date = new Date()): string {
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount))
}

export function formatHours(minutes: number): string {
  if (!minutes || minutes <= 0) return '0h 00m'
  const hrs = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  return `${hrs}h ${String(mins).padStart(2, '0')}m`
}

export function formatDurationHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':')
}

export function calculateDaysBetween(startISO: string, endISO: string): number {
  const start = new Date(`${startISO}T00:00:00`)
  const end = new Date(`${endISO}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
  return Math.max(1, diff)
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

export function offsetGpsByMeters(
  lat: number,
  lng: number,
  distanceMeters: number,
  bearingDegrees: number
): { lat: number; lng: number } {
  const R = 6378137
  const brng = (bearingDegrees * Math.PI) / 180
  const dLat = (distanceMeters * Math.cos(brng)) / R
  const dLng =
    (distanceMeters * Math.sin(brng)) / (R * Math.cos((Math.PI * lat) / 180))
  return {
    lat: Number((lat + (dLat * 180) / Math.PI).toFixed(6)),
    lng: Number((lng + (dLng * 180) / Math.PI).toFixed(6)),
  }
}

export function evaluateCheckInStatus(
  punchDate: Date,
  settings: OfficeSettings
): { status: AttendanceStatus; lateByMinutes: number } {
  const [sh, sm] = settings.shiftStart.split(':').map(Number)
  const shiftStartMinutes = (sh || 9) * 60 + (sm || 30)
  const punchMinutes = punchDate.getHours() * 60 + punchDate.getMinutes()
  const rawDiff = punchMinutes - shiftStartMinutes

  if (rawDiff <= settings.gracePeriodMinutes) {
    return { status: 'Present', lateByMinutes: Math.max(0, rawDiff) }
  }
  if (rawDiff >= settings.halfDayCutoffMinutes) {
    return { status: 'Half-Day', lateByMinutes: rawDiff }
  }
  return { status: 'Late', lateByMinutes: rawDiff }
}

/**
 * Generates a monthly zero-interest employee loan EMI repayment schedule.
 */
export function generateEmiSchedule(
  approvedAmount: number,
  tenureMonths: number,
  startMonth: string,
  paidInstallmentsCount = 0
): { emiAmount: number; schedule: EmiInstallment[]; paidAmount: number; remainingBalance: number } {
  const safeTenure = Math.max(1, Math.round(tenureMonths))
  const safeAmount = Math.max(0, Math.round(approvedAmount))
  const baseEmi = Math.floor(safeAmount / safeTenure)
  let remaining = safeAmount
  let paidAmount = 0
  const schedule: EmiInstallment[] = []

  for (let i = 1; i <= safeTenure; i++) {
    const isLast = i === safeTenure
    const principal = isLast ? remaining : Math.min(baseEmi, remaining)
    remaining = Math.max(0, remaining - principal)
    const isPaid = i <= paidInstallmentsCount
    if (isPaid) paidAmount += principal

    const mKey = addMonthsToKey(startMonth, i - 1)
    schedule.push({
      installmentNumber: i,
      monthKey: mKey,
      monthLabel: formatMonthKeyLabel(mKey),
      emiAmount: principal,
      principalDeducted: principal,
      remainingBalance: remaining,
      status: isPaid ? 'Paid' : 'Upcoming',
      paidAt: isPaid ? new Date().toISOString() : undefined,
    })
  }

  return {
    emiAmount: Math.round(safeAmount / safeTenure),
    schedule,
    paidAmount,
    remainingBalance: Math.max(0, safeAmount - paidAmount),
  }
}

/**
 * Returns next upcoming EMI installment for a loan.
 */
export function getNextUpcomingEmi(loan: LoanRecord): EmiInstallment | null {
  if (loan.status !== 'Approved') return null
  return loan.schedule.find((s) => s.status === 'Upcoming') || null
}

/**
 * Live payroll calculator driven by attendance, approved leaves, APPROVED incentives,
 * late marks, half-days, and active LOAN EMI deductions.
 */
export function computePayrollForEmployee(
  employee: Employee,
  attendance: AttendanceRecord[],
  leaves: LeaveRequest[],
  expenses: ExpenseClaim[],
  incentives: IncentiveEntry[],
  loans: LoanRecord[],
  settings: OfficeSettings
): PayrollSummary {
  const empAttendance = attendance.filter((a) => a.employeeId === employee.id)
  const empLeaves = leaves.filter(
    (l) => l.employeeId === employee.id && l.status === 'Approved'
  )
  const empIncentives = incentives.filter((i) => i.employeeId === employee.id)
  const approvedIncentives = empIncentives.filter((i) => i.status === 'Approved')
  const pendingIncentives = empIncentives.filter((i) => i.status === 'Pending')

  const empReimbursed = expenses
    .filter((e) => e.employeeId === employee.id && e.status === 'Reimbursed')
    .reduce((sum, e) => sum + e.amount, 0)

  // Auto-link next due EMI installment for each active Approved loan
  const activeEmiLines: ActiveEmiLine[] = []
  loans
    .filter((l) => l.employeeId === employee.id && l.status === 'Approved')
    .forEach((loan) => {
      const next = getNextUpcomingEmi(loan)
      if (next && next.emiAmount > 0) {
        activeEmiLines.push({
          loanId: loan.id,
          label: `${loan.type} EMI Deduction – Installment ${next.installmentNumber}/${loan.tenureMonths}`,
          amount: next.emiAmount,
          installmentNumber: next.installmentNumber,
          tenureMonths: loan.tenureMonths,
        })
      }
    })
  const loanEmiDeduction = activeEmiLines.reduce((s, line) => s + line.amount, 0)

  const workingDays = settings.workingDaysPerMonth
  const recordedPresent = empAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late'
  ).length
  const lateMarks = empAttendance.filter((a) => a.status === 'Late').length
  const halfDays = empAttendance.filter((a) => a.status === 'Half-Day').length
  const recordedAbsent = empAttendance.filter((a) => a.status === 'Absent').length
  const approvedLeaveDays = empLeaves.reduce((sum, l) => sum + l.days, 0)

  const extrapolatedPresent = Math.min(
    workingDays - approvedLeaveDays - recordedAbsent,
    Math.max(recordedPresent, workingDays - approvedLeaveDays - recordedAbsent - halfDays)
  )
  const effectivePresentDays = Math.max(0, extrapolatedPresent)
  const unpaidAbsentDays = recordedAbsent

  const perDaySalary = employee.baseSalary / workingDays
  const basicComponent = Math.round(employee.baseSalary * 0.58)
  const hraAllowance = Math.round(employee.baseSalary * 0.24)
  const specialAllowance = employee.baseSalary - basicComponent - hraAllowance

  const incentivesTotal = approvedIncentives.reduce((sum, i) => sum + i.amount, 0)
  const pendingIncentivesTotal = pendingIncentives.reduce((sum, i) => sum + i.amount, 0)
  const grossEarnings = employee.baseSalary + incentivesTotal

  const halfDayPenaltyUnits = Math.floor(
    lateMarks / Math.max(1, settings.lateMarksPerHalfDayDeduction)
  )
  const lateDeduction = Math.round(halfDayPenaltyUnits * (perDaySalary * 0.5))
  const halfDayDeduction = Math.round(halfDays * (perDaySalary * 0.5))
  const unpaidLeaveDeduction = Math.round(unpaidAbsentDays * perDaySalary)
  const pfTaxDeduction = Math.round(employee.baseSalary * 0.06)

  const totalDeductions =
    lateDeduction +
    halfDayDeduction +
    unpaidLeaveDeduction +
    loanEmiDeduction +
    pfTaxDeduction
  const netPayable = Math.max(0, grossEarnings - totalDeductions)

  return {
    employee,
    monthLabel: formatMonthLabel(),
    workingDays,
    presentDays: effectivePresentDays,
    lateMarks,
    halfDays,
    approvedLeaveDays,
    unpaidAbsentDays,
    perDaySalary: Math.round(perDaySalary),
    baseEarned: basicComponent,
    hraAllowance,
    specialAllowance,
    incentivesTotal,
    pendingIncentivesTotal,
    grossEarnings,
    lateDeduction,
    halfDayDeduction,
    unpaidLeaveDeduction,
    loanEmiDeduction,
    activeEmiLines,
    pfTaxDeduction,
    totalDeductions,
    netPayable,
    reimbursedExpenses: empReimbursed,
  }
}

export function generateAvatarSvg(
  initials: string,
  accentHex = '#0F2557',
  _bgTint = '#EFF4FA',
  verifiedTag?: string
): string {
  const safeInit = initials.slice(0, 2).toUpperCase()
  const badge = verifiedTag
    ? `<rect x="40" y="140" width="120" height="22" rx="4" fill="#FFFFFF" stroke="${accentHex}" stroke-width="1.8"/>
       <text x="100" y="155" text-anchor="middle" fill="${accentHex}" font-family="monospace" font-size="9.5" font-weight="700" letter-spacing="0.8">${verifiedTag}</text>`
    : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#F8FAFC" stop-opacity="1"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" fill="#F1F5F9"/>
    <rect width="200" height="200" fill="url(#g)"/>
    <circle cx="100" cy="84" r="34" fill="#FFFFFF" stroke="${accentHex}" stroke-width="3"/>
    <text x="100" y="93" text-anchor="middle" fill="${accentHex}" font-family="sans-serif" font-size="26" font-weight="800" letter-spacing="1">${safeInit}</text>
    <rect x="6" y="6" width="188" height="188" rx="12" fill="none" stroke="${accentHex}" stroke-opacity="0.28" stroke-width="1.5"/>
    ${badge}
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function generateSelfieSvg(
  name: string,
  initials: string,
  timeDisplay: string,
  coords: string,
  accentHex = '#10B981',
  punchType = 'CHECK-IN'
): string {
  const safeName = name.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 480" width="420" height="480">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1D1A13"/>
        <stop offset="100%" stop-color="#090909"/>
      </linearGradient>
      <radialGradient id="spot" cx="50%" cy="38%" r="48%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="420" height="480" fill="url(#bg)"/>
    <rect width="420" height="480" fill="url(#spot)"/>
    <path d="M28 60V28h32M360 28h32v32M28 420v32h32M360 452h32v-32" fill="none" stroke="${accentHex}" stroke-width="3"/>
    <rect x="44" y="42" width="150" height="28" rx="4" fill="#0A0A0A" stroke="${accentHex}" stroke-width="1.5"/>
    <circle cx="62" cy="56" r="5" fill="${accentHex}"/>
    <text x="76" y="60" fill="#F5F5F5" font-family="monospace" font-size="11" font-weight="700">${punchType} VERIFIED</text>
    <circle cx="210" cy="196" r="76" fill="#131313" stroke="#D4AF37" stroke-width="2.5"/>
    <circle cx="210" cy="196" r="88" fill="none" stroke="${accentHex}" stroke-opacity="0.35" stroke-dasharray="6 6" stroke-width="1.5"/>
    <path d="M88 380c12-68 58-102 122-102s110 34 122 102" fill="#131313" stroke="#D4AF37" stroke-width="2"/>
    <text x="210" y="210" text-anchor="middle" fill="#F5DF8A" font-family="sans-serif" font-size="52" font-weight="800">${initials.slice(0, 2).toUpperCase()}</text>
    <rect x="24" y="378" width="372" height="78" rx="8" fill="#0A0A0A" fill-opacity="0.92" stroke="#2F2F2F" stroke-width="1.5"/>
    <text x="42" y="403" fill="#F5F5F5" font-family="sans-serif" font-size="15" font-weight="800">${safeName}</text>
    <text x="42" y="424" fill="#D4AF37" font-family="monospace" font-size="12" font-weight="600">${timeDisplay} • AURAWORKS HQ</text>
    <text x="42" y="442" fill="#9CA3AF" font-family="monospace" font-size="10.5">GPS: ${coords}</text>
    <rect x="306" y="394" width="74" height="22" rx="4" fill="${accentHex}" fill-opacity="0.16" stroke="${accentHex}" stroke-width="1"/>
    <text x="343" y="409" text-anchor="middle" fill="${accentHex}" font-family="monospace" font-size="10" font-weight="700">FACE OK</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function generateReceiptSvg(
  vendor: string,
  category: string,
  amount: number,
  date: string,
  refNo: string
): string {
  const safeVendor = vendor.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const amt = formatCurrency(amount).replace('₹', 'INR ')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440">
    <rect width="360" height="440" fill="#121212"/>
    <rect x="28" y="24" width="304" height="392" rx="6" fill="#F7F5EE"/>
    <rect x="28" y="24" width="304" height="58" rx="6" fill="#141414"/>
    <text x="180" y="51" text-anchor="middle" fill="#D4AF37" font-family="sans-serif" font-size="15" font-weight="800" letter-spacing="2">TAX INVOICE</text>
    <text x="180" y="69" text-anchor="middle" fill="#A3A3A3" font-family="monospace" font-size="10">REF #${refNo}</text>
    <text x="48" y="116" fill="#111111" font-family="sans-serif" font-size="16" font-weight="800">${safeVendor}</text>
    <text x="48" y="136" fill="#525252" font-family="monospace" font-size="11">CATEGORY: ${category.toUpperCase()}</text>
    <text x="48" y="154" fill="#525252" font-family="monospace" font-size="11">DATE: ${date}</text>
    <line x1="48" y1="176" x2="312" y2="176" stroke="#D4D4D4" stroke-dasharray="4 4" stroke-width="1.5"/>
    <text x="48" y="206" fill="#262626" font-family="sans-serif" font-size="12" font-weight="600">Business Expense Charge</text>
    <text x="312" y="206" text-anchor="end" fill="#111111" font-family="monospace" font-size="12" font-weight="700">${amt}</text>
    <text x="48" y="232" fill="#525252" font-family="sans-serif" font-size="11">GST Included (18%)</text>
    <text x="312" y="232" text-anchor="end" fill="#525252" font-family="monospace" font-size="11">Included</text>
    <line x1="48" y1="258" x2="312" y2="258" stroke="#111111" stroke-width="2"/>
    <text x="48" y="290" fill="#111111" font-family="sans-serif" font-size="15" font-weight="800">TOTAL PAID</text>
    <text x="312" y="290" text-anchor="end" fill="#111111" font-family="monospace" font-size="18" font-weight="800">${amt}</text>
    <rect x="48" y="320" width="264" height="44" rx="4" fill="#E9F9F1" stroke="#10B981" stroke-width="1.5"/>
    <text x="180" y="347" text-anchor="middle" fill="#047857" font-family="monospace" font-size="12" font-weight="700">✓ PAYMENT VERIFIED — DIGITAL RECEIPT</text>
    <text x="180" y="394" text-anchor="middle" fill="#737373" font-family="monospace" font-size="9.5">AURAWORKS REIMBURSEMENT ARCHIVE</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
