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
  baseSalary: number // Monthly gross base in INR
  shiftStart: string // "09:30"
  shiftEnd: string // "18:30"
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
  timestamp: string // ISO string
  timeDisplay: string // "09:28 AM"
  lat: number
  lng: number
  distanceMeters: number
  selfieUrl: string
  verifiedInZone: boolean
}

export interface AttendanceRecord {
  id: string
  employeeId: string
  date: string // YYYY-MM-DD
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
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  days: number
  reason: string
  status: LeaveStatus
  appliedAt: string // ISO string
  reviewedBy?: string
  reviewedAt?: string
  adminNote?: string
}

export interface ExpenseClaim {
  id: string
  employeeId: string
  category: ExpenseCategory
  amount: number
  date: string // YYYY-MM-DD
  title: string
  description: string
  receiptUrl: string
  status: ExpenseStatus
  submittedAt: string
  reviewedAt?: string
  adminNote?: string
}

export interface IncentiveEntry {
  id: string
  employeeId: string
  department: Department
  date: string // YYYY-MM-DD
  label: string // e.g., "AI Calling Flow v2 Shipped" or "18 Qualified Bookings"
  metricValue: string // e.g., "2 Milestones" or "18 Calls Closed"
  amount: number // INR
  type: 'Bonus' | 'Daily Target' | 'Commission'
}

export interface OfficeSettings {
  companyName: string
  officeName: string
  officeAddress: string
  lat: number
  lng: number
  allowedRadiusMeters: number // 50m - 100m (and configurable up to 200m if needed)
  shiftStart: string // "09:30"
  shiftEnd: string // "18:30"
  gracePeriodMinutes: number // 15
  halfDayCutoffMinutes: number // 120 mins late or < 270 mins worked
  lateMarksPerHalfDayDeduction: number // e.g., 3 late marks = 0.5 day salary deduction
  workingDaysPerMonth: number // e.g., 26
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
  grossEarnings: number
  lateDeduction: number
  halfDayDeduction: number
  unpaidLeaveDeduction: number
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
  settings: OfficeSettings
  simulatedDistanceMeters: number // Used for instant geo-fence demo testing
  useRealGps: boolean
}
