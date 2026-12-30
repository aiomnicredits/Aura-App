import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createInitialState } from '../data/mockData'
import type {
  AppState,
  AttendanceRecord,
  Department,
  Employee,
  ExpenseClaim,
  ExpenseStatus,
  IncentiveEntry,
  IncentiveStatus,
  LeaveRequest,
  LeaveStatus,
  LoanRecord,
  LoanType,
  OfficeSettings,
  ToastMessage,
  UserRole,
} from '../types'
import {
  calculateDaysBetween,
  computePayrollForEmployee,
  evaluateCheckInStatus,
  formatTime12,
  generateAvatarSvg,
  generateEmiSchedule,
  getCurrentMonthKey,
  getTodayISO,
} from '../utils/calculations'

const STORAGE_KEY = 'auraworks-hrm-state-v3'

interface AppContextValue {
  state: AppState
  currentEmployee: Employee
  toasts: ToastMessage[]
  notify: (type: ToastMessage['type'], title: string, description?: string) => void
  dismissToast: (id: string) => void
  loginByPhone: (phone: string, asRole?: UserRole) => Employee | null
  registerNewEmployee: (payload: {
    name: string
    phone: string
    email: string
    department: Department
    designation: string
    baseSalary: number
    facePhotoUrl: string
  }) => Employee
  logout: () => void
  switchRole: (role: UserRole) => void
  switchCurrentEmployee: (employeeId: string) => void
  setSimulatedDistance: (meters: number) => void
  setUseRealGps: (flag: boolean) => void
  punchIn: (payload: {
    selfieUrl: string
    lat: number
    lng: number
    distanceMeters: number
  }) => void
  punchOut: (payload: {
    selfieUrl: string
    lat: number
    lng: number
    distanceMeters: number
  }) => void
  applyLeave: (payload: {
    type: LeaveRequest['type']
    startDate: string
    endDate: string
    reason: string
  }) => void
  reviewLeave: (leaveId: string, status: LeaveStatus, adminNote?: string) => void
  submitExpense: (payload: {
    category: ExpenseClaim['category']
    amount: number
    date: string
    title: string
    description: string
    receiptUrl: string
  }) => void
  reviewExpense: (expenseId: string, status: ExpenseStatus, adminNote?: string) => void
  addIncentive: (payload: Omit<IncentiveEntry, 'id'>) => void
  reviewIncentive: (incentiveId: string, status: IncentiveStatus) => void
  requestLoan: (payload: {
    type: LoanType
    amount: number
    tenureMonths: number
    startMonth: string
    reason: string
  }) => void
  approveLoan: (payload: {
    loanId: string
    approvedAmount: number
    tenureMonths: number
    adminNote?: string
  }) => void
  rejectLoan: (loanId: string, adminNote?: string) => void
  markNextEmiPaid: (loanId: string) => void
  finalizeMonthlyEmis: () => number
  addEmployee: (payload: {
    name: string
    phone: string
    email: string
    department: Department
    designation: string
    baseSalary: number
    shiftStart: string
    shiftEnd: string
  }) => void
  updateEmployee: (employeeId: string, patch: Partial<Employee>) => void
  updateSettings: (patch: Partial<OfficeSettings>) => void
  resetDemoData: () => void
  payrollByEmployeeId: Record<string, ReturnType<typeof computePayrollForEmployee>>
}

const AppContext = createContext<AppContextValue | null>(null)

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (
        parsed &&
        Array.isArray(parsed.employees) &&
        parsed.employees.length > 0 &&
        Array.isArray(parsed.loans) &&
        parsed.settings
      ) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  return createInitialState()
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4200)
    },
    []
  )

  const currentEmployee = useMemo(() => {
    return (
      state.employees.find((e) => e.id === state.currentEmployeeId) ||
      state.employees[0]
    )
  }, [state.employees, state.currentEmployeeId])

  const payrollByEmployeeId = useMemo(() => {
    const map: Record<string, ReturnType<typeof computePayrollForEmployee>> = {}
    state.employees.forEach((emp) => {
      map[emp.id] = computePayrollForEmployee(
        emp,
        state.attendance,
        state.leaves,
        state.expenses,
        state.incentives,
        state.loans,
        state.settings
      )
    })
    return map
  }, [
    state.employees,
    state.attendance,
    state.leaves,
    state.expenses,
    state.incentives,
    state.loans,
    state.settings,
  ])

  const loginByPhone = useCallback(
    (phone: string, asRole?: UserRole): Employee | null => {
      const digits = phone.replace(/\D/g, '').slice(-10)
      const matched = state.employees.find((e) => e.phone.endsWith(digits))
      if (matched) {
        const targetRole = asRole || matched.role
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          currentEmployeeId: matched.id,
          activeRole: targetRole,
        }))
        notify(
          'success',
          `Welcome back, ${matched.name.split(' ')[0]}`,
          `Signed in to ${targetRole === 'admin' ? 'Admin Command Center' : 'Staff Portal'}`
        )
        return matched
      }
      return null
    },
    [state.employees, notify]
  )

  const registerNewEmployee = useCallback(
    (payload: {
      name: string
      phone: string
      email: string
      department: Department
      designation: string
      baseSalary: number
      facePhotoUrl: string
    }): Employee => {
      const id = `emp-${Date.now()}`
      const codePrefix = payload.department === 'IT' ? 'AW-IT' : 'AW-NI'
      const num = 300 + state.employees.length
      const newEmp: Employee = {
        id,
        employeeCode: `${codePrefix}-${num}`,
        name: payload.name.trim(),
        phone: payload.phone.replace(/\D/g, '').slice(-10),
        email:
          payload.email.trim() ||
          `${payload.name.toLowerCase().replace(/\s+/g, '.')}@auraworks.in`,
        department: payload.department,
        designation:
          payload.designation.trim() ||
          (payload.department === 'IT' ? 'Developer' : 'Telecaller'),
        role: 'employee',
        avatarUrl: payload.facePhotoUrl,
        faceRegistered: true,
        joinDate: getTodayISO(),
        baseSalary: payload.baseSalary || 40000,
        shiftStart: state.settings.shiftStart,
        shiftEnd: state.settings.shiftEnd,
        bankLast4: String(1000 + Math.floor(Math.random() * 8999)),
        panMasked: 'NEWAW****X',
        leaveBalance: { Casual: 12, Sick: 8, Emergency: 4 },
        active: true,
      }
      setState((prev) => ({
        ...prev,
        employees: [...prev.employees, newEmp],
        currentEmployeeId: newEmp.id,
        activeRole: 'employee',
        isAuthenticated: true,
      }))
      notify('success', 'Employee Profile Registered', `${newEmp.name} (${newEmp.employeeCode})`)
      return newEmp
    },
    [state.employees.length, state.settings.shiftStart, state.settings.shiftEnd, notify]
  )

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }))
    notify('info', 'Signed Out', 'You have safely exited AuraWorks.')
  }, [notify])

  const switchRole = useCallback(
    (role: UserRole) => {
      setState((prev) => ({ ...prev, activeRole: role }))
      notify(
        'info',
        role === 'admin' ? 'Admin / CEO View Active' : 'Employee View Active',
        role === 'admin' ? 'Full org financial records unlocked.' : `Viewing as ${currentEmployee.name}`
      )
    },
    [notify, currentEmployee.name]
  )

  const switchCurrentEmployee = useCallback(
    (employeeId: string) => {
      const target = state.employees.find((e) => e.id === employeeId)
      if (!target) return
      setState((prev) => ({ ...prev, currentEmployeeId: employeeId }))
      notify('info', `Switched Profile: ${target.name}`, `${target.department} • ${target.designation}`)
    },
    [state.employees, notify]
  )

  const setSimulatedDistance = useCallback((meters: number) => {
    setState((prev) => ({ ...prev, simulatedDistanceMeters: meters, useRealGps: false }))
  }, [])

  const setUseRealGps = useCallback((flag: boolean) => {
    setState((prev) => ({ ...prev, useRealGps: flag }))
  }, [])

  const punchIn = useCallback(
    (payload: { selfieUrl: string; lat: number; lng: number; distanceMeters: number }) => {
      const now = new Date()
      const today = getTodayISO()
      const { status, lateByMinutes } = evaluateCheckInStatus(now, state.settings)
      const timeDisplay = formatTime12(now)
      const empId = state.currentEmployeeId

      setState((prev) => {
        const existingIdx = prev.attendance.findIndex(
          (a) => a.employeeId === empId && a.date === today
        )
        const updatedRecord: AttendanceRecord = {
          id: existingIdx >= 0 ? prev.attendance[existingIdx].id : `att-${today}-${empId}`,
          employeeId: empId,
          date: today,
          status,
          checkIn: {
            timestamp: now.toISOString(),
            timeDisplay,
            lat: payload.lat,
            lng: payload.lng,
            distanceMeters: payload.distanceMeters,
            selfieUrl: payload.selfieUrl,
            verifiedInZone: payload.distanceMeters <= prev.settings.allowedRadiusMeters,
          },
          workingMinutes: 1,
          lateByMinutes,
          notes:
            status === 'Present'
              ? lateByMinutes > 0
                ? `Checked in within ${prev.settings.gracePeriodMinutes}m grace`
                : 'On-time verified geo-selfie punch'
              : status === 'Late'
              ? `Auto Late Mark (+${lateByMinutes}m past shift start)`
              : `Auto Half-Day (+${lateByMinutes}m past shift start)`,
        }

        const nextAttendance = [...prev.attendance]
        if (existingIdx >= 0) nextAttendance[existingIdx] = updatedRecord
        else nextAttendance.unshift(updatedRecord)
        return { ...prev, attendance: nextAttendance }
      })

      notify(
        status === 'Present' ? 'success' : 'warning',
        `Punch-In Verified • ${timeDisplay}`,
        `Status: ${status} (${payload.distanceMeters}m from HQ)`
      )
    },
    [state.currentEmployeeId, state.settings, notify]
  )

  const punchOut = useCallback(
    (payload: { selfieUrl: string; lat: number; lng: number; distanceMeters: number }) => {
      const now = new Date()
      const today = getTodayISO()
      const timeDisplay = formatTime12(now)
      const empId = state.currentEmployeeId

      setState((prev) => {
        const idx = prev.attendance.findIndex(
          (a) => a.employeeId === empId && a.date === today
        )
        if (idx < 0) return prev
        const rec = prev.attendance[idx]
        const inMs = rec.checkIn ? new Date(rec.checkIn.timestamp).getTime() : now.getTime()
        const minsWorked = Math.max(1, Math.round((now.getTime() - inMs) / 60000))
        const nextStatus = minsWorked < 240 && rec.status === 'Present' ? 'Half-Day' : rec.status

        const nextAttendance = [...prev.attendance]
        nextAttendance[idx] = {
          ...rec,
          status: nextStatus,
          workingMinutes: Math.max(rec.workingMinutes, minsWorked),
          checkOut: {
            timestamp: now.toISOString(),
            timeDisplay,
            lat: payload.lat,
            lng: payload.lng,
            distanceMeters: payload.distanceMeters,
            selfieUrl: payload.selfieUrl,
            verifiedInZone: payload.distanceMeters <= prev.settings.allowedRadiusMeters,
          },
        }
        return { ...prev, attendance: nextAttendance }
      })

      notify('success', `Punch-Out Recorded • ${timeDisplay}`, 'Selfie, timestamp & GPS locked.')
    },
    [state.currentEmployeeId, notify]
  )

  const applyLeave = useCallback(
    (payload: {
      type: LeaveRequest['type']
      startDate: string
      endDate: string
      reason: string
    }) => {
      const days = calculateDaysBetween(payload.startDate, payload.endDate)
      const newLeave: LeaveRequest = {
        id: `lv-${Date.now()}`,
        employeeId: state.currentEmployeeId,
        type: payload.type,
        startDate: payload.startDate,
        endDate: payload.endDate,
        days,
        reason: payload.reason.trim(),
        status: 'Pending',
        appliedAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, leaves: [newLeave, ...prev.leaves] }))
      notify('success', `${payload.type} Leave Submitted`, `${days} day(s) awaiting Admin approval.`)
    },
    [state.currentEmployeeId, notify]
  )

  const reviewLeave = useCallback(
    (leaveId: string, status: LeaveStatus, adminNote?: string) => {
      setState((prev) => {
        const target = prev.leaves.find((l) => l.id === leaveId)
        if (!target) return prev
        const nextLeaves = prev.leaves.map((l) =>
          l.id === leaveId
            ? {
                ...l,
                status,
                reviewedBy: 'Sirisha Rao',
                reviewedAt: new Date().toISOString(),
                adminNote:
                  adminNote ||
                  (status === 'Approved' ? 'Approved via Admin Console' : 'Declined by Admin'),
              }
            : l
        )
        const nextEmployees =
          status === 'Approved' && target.status !== 'Approved'
            ? prev.employees.map((e) =>
                e.id === target.employeeId
                  ? {
                      ...e,
                      leaveBalance: {
                        ...e.leaveBalance,
                        [target.type]: Math.max(0, e.leaveBalance[target.type] - target.days),
                      },
                    }
                  : e
              )
            : prev.employees

        return { ...prev, leaves: nextLeaves, employees: nextEmployees }
      })
      notify(
        status === 'Approved' ? 'success' : 'error',
        `Leave Request ${status}`,
        'Employee balance & payroll updated instantly.'
      )
    },
    [notify]
  )

  const submitExpense = useCallback(
    (payload: {
      category: ExpenseClaim['category']
      amount: number
      date: string
      title: string
      description: string
      receiptUrl: string
    }) => {
      const claim: ExpenseClaim = {
        id: `exp-${Date.now()}`,
        employeeId: state.currentEmployeeId,
        category: payload.category,
        amount: Number(payload.amount),
        date: payload.date,
        title: payload.title.trim(),
        description: payload.description.trim(),
        receiptUrl: payload.receiptUrl,
        status: 'Pending',
        submittedAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, expenses: [claim, ...prev.expenses] }))
      notify('success', 'Expense Claim Submitted', `₹${claim.amount.toLocaleString('en-IN')} queued for review.`)
    },
    [state.currentEmployeeId, notify]
  )

  const reviewExpense = useCallback(
    (expenseId: string, status: ExpenseStatus, adminNote?: string) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? { ...e, status, reviewedAt: new Date().toISOString(), adminNote: adminNote || e.adminNote }
            : e
        ),
      }))
      notify(
        status === 'Rejected' ? 'error' : 'success',
        `Claim Marked ${status}`,
        status === 'Reimbursed' ? 'Reimbursement ledger updated.' : 'Status synced with employee.'
      )
    },
    [notify]
  )

  const addIncentive = useCallback(
    (payload: Omit<IncentiveEntry, 'id'>) => {
      const entry: IncentiveEntry = { ...payload, id: `inc-${Date.now()}` }
      setState((prev) => ({ ...prev, incentives: [entry, ...prev.incentives] }))
      notify(
        'success',
        payload.status === 'Approved' ? 'Incentive Awarded & Linked to Payroll' : 'Incentive Submitted',
        `₹${entry.amount.toLocaleString('en-IN')} • ${entry.category}`
      )
    },
    [notify]
  )

  const reviewIncentive = useCallback(
    (incentiveId: string, status: IncentiveStatus) => {
      setState((prev) => ({
        ...prev,
        incentives: prev.incentives.map((i) => (i.id === incentiveId ? { ...i, status } : i)),
      }))
      notify(
        status === 'Approved' ? 'success' : 'error',
        `Incentive ${status}`,
        status === 'Approved' ? 'Automatically added to monthly Earnings & PDF Slip.' : 'Removed from payroll.'
      )
    },
    [notify]
  )

  const requestLoan = useCallback(
    (payload: {
      type: LoanType
      amount: number
      tenureMonths: number
      startMonth: string
      reason: string
    }) => {
      const safeAmt = Math.max(1000, Math.round(payload.amount))
      const safeTenure = Math.max(1, Math.min(36, Math.round(payload.tenureMonths)))
      const newLoan: LoanRecord = {
        id: `ln-${Date.now()}`,
        employeeId: state.currentEmployeeId,
        type: payload.type,
        requestedAmount: safeAmt,
        approvedAmount: 0,
        tenureMonths: safeTenure,
        startMonth: payload.startMonth || getCurrentMonthKey(),
        reason: payload.reason.trim(),
        status: 'Pending',
        requestedAt: new Date().toISOString(),
        emiAmount: Math.round(safeAmt / safeTenure),
        paidAmount: 0,
        remainingBalance: 0,
        schedule: [],
      }
      setState((prev) => ({ ...prev, loans: [newLoan, ...prev.loans] }))
      notify(
        'success',
        `${payload.type} Request Submitted`,
        `₹${safeAmt.toLocaleString('en-IN')} over ${safeTenure} mo • Awaiting Admin approval.`
      )
    },
    [state.currentEmployeeId, notify]
  )

  const approveLoan = useCallback(
    (payload: {
      loanId: string
      approvedAmount: number
      tenureMonths: number
      adminNote?: string
    }) => {
      setState((prev) => ({
        ...prev,
        loans: prev.loans.map((loan) => {
          if (loan.id !== payload.loanId) return loan
          const generated = generateEmiSchedule(
            payload.approvedAmount,
            payload.tenureMonths,
            loan.startMonth,
            0
          )
          return {
            ...loan,
            status: 'Approved',
            approvedAmount: payload.approvedAmount,
            tenureMonths: payload.tenureMonths,
            reviewedBy: 'Sirisha Rao',
            reviewedAt: new Date().toISOString(),
            adminNote: payload.adminNote || 'Approved — EMI schedule auto-generated.',
            ...generated,
          }
        }),
      }))
      notify(
        'success',
        'Loan Approved & EMI Schedule Created',
        `₹${payload.approvedAmount.toLocaleString('en-IN')} / ${payload.tenureMonths} mo linked to Payroll.`
      )
    },
    [notify]
  )

  const rejectLoan = useCallback(
    (loanId: string, adminNote?: string) => {
      setState((prev) => ({
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId
            ? {
                ...l,
                status: 'Rejected',
                reviewedBy: 'Sirisha Rao',
                reviewedAt: new Date().toISOString(),
                adminNote: adminNote || 'Declined by Owner / Finance.',
              }
            : l
        ),
      }))
      notify('error', 'Loan Request Rejected', 'Employee notified of decision.')
    },
    [notify]
  )

  const markNextEmiPaid = useCallback(
    (loanId: string) => {
      setState((prev) => ({
        ...prev,
        loans: prev.loans.map((loan) => {
          if (loan.id !== loanId || loan.status !== 'Approved') return loan
          const nextIdx = loan.schedule.findIndex((s) => s.status === 'Upcoming')
          if (nextIdx < 0) return loan
          const nextSched = loan.schedule.map((item, i) =>
            i === nextIdx ? { ...item, status: 'Deducted' as const, paidAt: new Date().toISOString() } : item
          )
          const paidAmount = nextSched
            .filter((s) => s.status === 'Paid' || s.status === 'Deducted')
            .reduce((sum, s) => sum + s.principalDeducted, 0)
          const remainingBalance = Math.max(0, loan.approvedAmount - paidAmount)
          const completed = remainingBalance === 0
          return {
            ...loan,
            schedule: nextSched,
            paidAmount,
            remainingBalance,
            status: completed ? 'Completed' : 'Approved',
          }
        }),
      }))
      notify('success', 'EMI Installment Deducted', 'Remaining loan balance reduced & synced to Payroll.')
    },
    [notify]
  )

  const finalizeMonthlyEmis = useCallback((): number => {
    let deductedCount = 0
    setState((prev) => {
      const nextLoans = prev.loans.map((loan) => {
        if (loan.status !== 'Approved') return loan
        const nextIdx = loan.schedule.findIndex((s) => s.status === 'Upcoming')
        if (nextIdx < 0) return loan
        deductedCount += 1
        const nextSched = loan.schedule.map((item, i) =>
          i === nextIdx ? { ...item, status: 'Deducted' as const, paidAt: new Date().toISOString() } : item
        )
        const paidAmount = nextSched
          .filter((s) => s.status === 'Paid' || s.status === 'Deducted')
          .reduce((sum, s) => sum + s.principalDeducted, 0)
        const remainingBalance = Math.max(0, loan.approvedAmount - paidAmount)
        return {
          ...loan,
          schedule: nextSched,
          paidAmount,
          remainingBalance,
          status: remainingBalance === 0 ? ('Completed' as const) : ('Approved' as const),
        }
      })
      return { ...prev, loans: nextLoans }
    })
    if (deductedCount > 0) {
      notify(
        'success',
        `Payroll Finalized — ${deductedCount} EMI(s) Deducted`,
        'Loan balances updated across the organization.'
      )
    } else {
      notify('info', 'No Upcoming EMIs Due', 'All active loan schedules are up to date.')
    }
    return deductedCount
  }, [notify])

  const addEmployee = useCallback(
    (payload: {
      name: string
      phone: string
      email: string
      department: Department
      designation: string
      baseSalary: number
      shiftStart: string
      shiftEnd: string
    }) => {
      const initials = payload.name
        .split(' ')
        .map((p) => p[0])
        .join('')
      const prefix = payload.department === 'IT' ? 'AW-IT' : 'AW-NI'
      const newEmp: Employee = {
        id: `emp-${Date.now()}`,
        employeeCode: `${prefix}-${210 + state.employees.length}`,
        name: payload.name.trim(),
        phone: payload.phone.replace(/\D/g, '').slice(-10),
        email:
          payload.email.trim() ||
          `${payload.name.toLowerCase().replace(/\s+/g, '.')}@auraworks.in`,
        department: payload.department,
        designation: payload.designation.trim(),
        role: 'employee',
        avatarUrl: generateAvatarSvg(
          initials,
          payload.department === 'IT' ? '#0F2557' : '#16A34A',
          '#EFF4FA',
          payload.department === 'IT' ? 'IT • STAFF' : 'NON-IT'
        ),
        faceRegistered: false,
        joinDate: getTodayISO(),
        baseSalary: Number(payload.baseSalary) || 35000,
        shiftStart: payload.shiftStart || state.settings.shiftStart,
        shiftEnd: payload.shiftEnd || state.settings.shiftEnd,
        bankLast4: String(1000 + Math.floor(Math.random() * 8999)),
        panMasked: 'NEWAW****A',
        leaveBalance: { Casual: 12, Sick: 8, Emergency: 4 },
        active: true,
      }
      setState((prev) => ({ ...prev, employees: [...prev.employees, newEmp] }))
      notify('success', 'Staff Member Added', `${newEmp.name} (${newEmp.employeeCode}) joined AuraWorks.`)
    },
    [state.employees.length, state.settings.shiftStart, state.settings.shiftEnd, notify]
  )

  const updateEmployee = useCallback(
    (employeeId: string, patch: Partial<Employee>) => {
      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) => (e.id === employeeId ? { ...e, ...patch } : e)),
      }))
      notify('success', 'Profile Updated', 'Changes synced across payroll & roster.')
    },
    [notify]
  )

  const updateSettings = useCallback(
    (patch: Partial<OfficeSettings>) => {
      setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
      notify('success', 'Policy & Geo-Fence Saved', 'New GPS radius and shift rules are live.')
    },
    [notify]
  )

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState()
    fresh.isAuthenticated = true
    fresh.activeRole = state.activeRole
    setState(fresh)
    localStorage.removeItem(STORAGE_KEY)
    notify('info', 'Demo Data Restored', 'All staff, loans, EMIs, incentives & payroll reset.')
  }, [state.activeRole, notify])

  return (
    <AppContext.Provider
      value={{
        state,
        currentEmployee,
        toasts,
        notify,
        dismissToast,
        loginByPhone,
        registerNewEmployee,
        logout,
        switchRole,
        switchCurrentEmployee,
        setSimulatedDistance,
        setUseRealGps,
        punchIn,
        punchOut,
        applyLeave,
        reviewLeave,
        submitExpense,
        reviewExpense,
        addIncentive,
        reviewIncentive,
        requestLoan,
        approveLoan,
        rejectLoan,
        markNextEmiPaid,
        finalizeMonthlyEmis,
        addEmployee,
        updateEmployee,
        updateSettings,
        resetDemoData,
        payrollByEmployeeId,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
