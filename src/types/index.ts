export type Department = 'IT' | 'Non-IT'

export type AttendanceStatus = 'Present' | 'Late' | 'Half-Day' | 'Absent' | 'On Leave'

export type LeaveType = 'Casual' | 'Sick' | 'Emergency'

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected'

export type ExpenseCategory =
  | 'Travel'
  | 'Client Meeting'
  | 'Office Supplies'
  | 'Software & AI Tools'
  | 'Meals'

export type ExpenseStatus = 'Pending' | 'Approved' | 'Rejected' | 'Reimbursed'

export type UserRole = 'employee' | 'admin'

export interface Employee {
  id: string
  employeeCode: string
  name: string
  phone: string
  email: string
  department: Department
  designation: string
  role: UserRole
  avatarUrl: string
  faceRegistered: boolean
  joinDate: string
  baseSalary: number
  shiftStart: string
  shiftEnd: string
  bankLast4: string
  panMasked: string
  leaveBalance: {
    Casual: number
    Sick: number
    Emergency: number
  }
  active: boolean
}

export interface PunchMeta {
  timestamp: string
  timeDisplay: string
  lat: number
  lng: number
  distanceMeters: number
  selfieUrl: string
  verifiedInZone: boolean
}

export interface AttendanceRecord {
  id: string
  employeeId: string
  date: string
  status: AttendanceStatus
  checkIn?: PunchMeta
  checkOut?: PunchMeta
  workingMinutes: number
  lateByMinutes: number
  notes?: string
}

export interface LeaveRequest {
  id: string
  employeeId: string
  type: LeaveType
  startDate: string
  endDate: string
  days: number
  reason: string
  status: LeaveStatus
  appliedAt: string
  reviewedBy?: string
  reviewedAt?: string
  adminNote?: string
}

export interface ExpenseClaim {
  id: string
  employeeId: string
  category: ExpenseCategory
  amount: number
  date: string
  title: string
  description: string
  receiptUrl: string
  status: ExpenseStatus
  submittedAt: string
  reviewedAt?: string
  adminNote?: string
}

export type IncentiveStatus = 'Pending' | 'Approved' | 'Rejected'
export type IncentiveFrequency = 'One-Time' | 'Recurring'

export interface IncentiveEntry {
  id: string
  employeeId: string
  department: Department
  date: string
  category: string
  label: string
  metricValue: string
  amount: number
  type: 'Bonus' | 'Daily Target' | 'Commission'
  frequency: IncentiveFrequency
  status: IncentiveStatus
}

export type LoanType = 'Loan' | 'Salary Advance'
export type LoanStatus = 'Pending' | 'Approved' | 'Rejected' | 'Completed'
export type EmiStatus = 'Paid' | 'Deducted' | 'Upcoming'

export interface EmiInstallment {
  installmentNumber: number
  monthKey: string // "YYYY-MM"
  monthLabel: string // "Dec 2026"
  emiAmount: number
  principalDeducted: number
  remainingBalance: number
  status: EmiStatus
  paidAt?: string
}

export interface LoanRecord {
  id: string
  employeeId: string
  type: LoanType
  requestedAmount: number
  approvedAmount: number
  tenureMonths: number
  startMonth: string // "YYYY-MM"
  reason: string
  status: LoanStatus
  requestedAt: string
  reviewedBy?: string
  reviewedAt?: string
  adminNote?: string
  emiAmount: number
  paidAmount: number
  remainingBalance: number
  schedule: EmiInstallment[]
}

export interface OfficeSettings {
  companyName: string
  officeName: string
  officeAddress: string
  lat: number
  lng: number
  allowedRadiusMeters: number
  shiftStart: string
  shiftEnd: string
  gracePeriodMinutes: number
  halfDayCutoffMinutes: number
  lateMarksPerHalfDayDeduction: number
  workingDaysPerMonth: number
}

export interface ActiveEmiLine {
  loanId: string
  label: string
  amount: number
  installmentNumber: number
  tenureMonths: number
}

export interface PayrollSummary {
  employee: Employee
  monthLabel: string
  workingDays: number
  presentDays: number
  lateMarks: number
  halfDays: number
  approvedLeaveDays: number
  unpaidAbsentDays: number
  perDaySalary: number
  baseEarned: number
  hraAllowance: number
  specialAllowance: number
  incentivesTotal: number
  pendingIncentivesTotal: number
  grossEarnings: number
  lateDeduction: number
  halfDayDeduction: number
  unpaidLeaveDeduction: number
  loanEmiDeduction: number
  activeEmiLines: ActiveEmiLine[]
  pfTaxDeduction: number
  totalDeductions: number
  netPayable: number
  reimbursedExpenses: number
}

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  description?: string
}

export interface AppState {
  isAuthenticated: boolean
  activeRole: UserRole
  currentEmployeeId: string
  employees: Employee[]
  attendance: AttendanceRecord[]
  leaves: LeaveRequest[]
  expenses: ExpenseClaim[]
  incentives: IncentiveEntry[]
  loans: LoanRecord[]
  settings: OfficeSettings
  simulatedDistanceMeters: number
  useRealGps: boolean
}
