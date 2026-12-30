import React, { useMemo, useState } from 'react'
import {
  Award,
  CalendarDays,
  ChevronRight,
  Clock,
  Landmark,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { AttendanceStatus, Department, Employee } from '../../types'
import { formatCurrency, formatDateShort, getTodayISO } from '../../utils/calculations'
import { InitialsBadge, StatusBadge } from '../ui/Primitives'

export const EmployeeDirectory: React.FC<{
  heading?: string
  subheading?: string
}> = ({
  heading = 'Employee Directory',
  subheading = 'Clean name-based staff roster with live status & privacy-protected profiles.',
}) => {
  const { state, currentEmployee, payrollByEmployeeId } = useApp()
  const [query, setQuery] = useState('')
  const [deptFilter, setDeptFilter] = useState<'ALL' | Department>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL')
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null)

  const todayISO = getTodayISO()

  const statusByEmpId = useMemo(() => {
    const map = new Map<string, AttendanceStatus>()
    state.attendance
      .filter((a) => a.date === todayISO)
      .forEach((a) => map.set(a.employeeId, a.status))
    return map
  }, [state.attendance, todayISO])

  const filtered = useMemo(() => {
    return state.employees.filter((emp) => {
      if (deptFilter !== 'ALL' && emp.department !== deptFilter) return false
      const liveStatus = statusByEmpId.get(emp.id) || 'Absent'
      if (statusFilter !== 'ALL' && liveStatus !== statusFilter) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        return (
          emp.name.toLowerCase().includes(q) ||
          emp.employeeCode.toLowerCase().includes(q) ||
          emp.designation.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [state.employees, deptFilter, statusFilter, statusByEmpId, query])

  const selectedEmp: Employee | null = selectedEmpId
    ? state.employees.find((e) => e.id === selectedEmpId) || null
    : null

  const canViewFinancials = (emp: Employee) =>
    state.activeRole === 'admin' || emp.id === currentEmployee.id

  const getBadgeAccent = (status: AttendanceStatus) => {
    if (status === 'Present') return 'emerald' as const
    if (status === 'Absent') return 'crimson' as const
    if (status === 'Late' || status === 'Half-Day') return 'amber' as const
    return 'navy' as const
  }

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wider text-[#0F2557]">
            <Users className="h-5 w-5 text-[#0F2557]" />
            {heading}
          </h2>
          <p className="font-mono text-[11px] text-[#64748B]">{subheading}</p>
        </div>
        <span className="rounded-sm border border-[#CBD5E1] bg-white px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#0F2557]">
          {filtered.length} / {state.employees.length} Staff
        </span>
      </div>

      {/* Filters */}
      <div className="cred-card flex flex-wrap items-center gap-3 rounded-sm p-3.5">
        <div className="relative min-w-[210px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID (AW-IT-101), or role..."
            className="cred-input w-full rounded-sm py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as 'ALL' | Department)}
          className="cred-input rounded-sm px-3 py-2 font-mono text-[11px]"
        >
          <option value="ALL">All Departments</option>
          <option value="IT">IT Staff</option>
          <option value="Non-IT">Non-IT Staff</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)}
          className="cred-input rounded-sm px-3 py-2 font-mono text-[11px]"
        >
          <option value="ALL">All Status</option>
          <option value="Present">Present</option>
          <option value="Late">Late</option>
          <option value="Half-Day">Half-Day</option>
          <option value="On Leave">On Leave</option>
          <option value="Absent">Absent</option>
        </select>
      </div>

      {/* Clean One-by-One Directory List */}
      <div className="cred-card divide-y divide-[#E2E8F0] overflow-hidden rounded-sm">
        {filtered.map((emp) => {
          const liveStatus = statusByEmpId.get(emp.id) || 'Absent'
          const isMe = emp.id === currentEmployee.id
          return (
            <button
              key={emp.id}
              type="button"
              onClick={() => setSelectedEmpId(emp.id)}
              className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#EFF4FA]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <InitialsBadge
                  name={emp.name}
                  size="md"
                  accent={getBadgeAccent(liveStatus)}
                  statusDot={liveStatus}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-display text-sm font-bold text-[#0F172A] group-hover:text-[#0F2557]">
                      {emp.name}
                    </span>
                    <span className="rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0F2557]">
                      {emp.employeeCode}
                    </span>
                    {isMe && (
                      <span className="rounded-sm border border-[#86EFAC] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#15803D]">
                        You
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <StatusBadge label={emp.department} dot={false} />
                    <span className="truncate text-xs text-[#475569]">{emp.designation}</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <div className="hidden sm:block">
                  <StatusBadge label={liveStatus} />
                </div>
                <ChevronRight className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#0F2557]" />
              </div>
            </button>
          )
        })}

        {filtered.length === 0 && (
          <div className="px-4 py-12 text-center text-xs text-[#64748B]">
            No employees match your search filters.
          </div>
        )}
      </div>

      {/* Employee Profile Slide-Over Drawer */}
      {selectedEmp && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F2557]/45 backdrop-blur-[2px]"
          onClick={() => setSelectedEmpId(null)}
        >
          <div
            className="animate-slide-in-right flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#CBD5E1] bg-white shadow-[-16px_0_50px_rgba(15,37,87,0.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Navy Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-[#0F2557] px-5 py-5 text-white">
              <div className="flex items-center gap-3.5">
                <InitialsBadge
                  name={selectedEmp.name}
                  size="lg"
                  inverted
                  statusDot={statusByEmpId.get(selectedEmp.id) || 'Absent'}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-blue-200">
                      {selectedEmp.employeeCode}
                    </span>
                    <span className="rounded-sm bg-white/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white">
                      {selectedEmp.department}
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-white">
                    {selectedEmp.name}
                  </h3>
                  <p className="text-xs text-blue-200">{selectedEmp.designation}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmpId(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/25 bg-white/10 text-white hover:bg-white/20"
                aria-label="Close profile drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Live status */}
              <div className="flex items-center justify-between rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Live Attendance Status
                </span>
                <StatusBadge label={statusByEmpId.get(selectedEmp.id) || 'Absent'} />
              </div>

              {/* Personal & Contact Details */}
              <div className="space-y-2.5 rounded-sm border border-[#E2E8F0] p-4">
                <h4 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F2557]">
                  Personal &amp; Shift Details
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2.5 text-[#334155]">
                    <Phone className="h-3.5 w-3.5 text-[#0F2557]" /> +91 {selectedEmp.phone}
                  </div>
                  <div className="flex items-center gap-2.5 text-[#334155]">
                    <Mail className="h-3.5 w-3.5 text-[#0F2557]" /> {selectedEmp.email}
                  </div>
                  <div className="flex items-center gap-2.5 text-[#334155]">
                    <Clock className="h-3.5 w-3.5 text-[#0F2557]" /> Shift: {selectedEmp.shiftStart} – {selectedEmp.shiftEnd}
                  </div>
                  <div className="flex items-center gap-2.5 text-[#334155]">
                    <CalendarDays className="h-3.5 w-3.5 text-[#0F2557]" /> Joined: {formatDateShort(selectedEmp.joinDate)}
                  </div>
                </div>
              </div>

              {/* Monthly Attendance Summary */}
              {(() => {
                const payroll = payrollByEmployeeId[selectedEmp.id]
                if (!payroll) return null
                return (
                  <div className="space-y-2.5 rounded-sm border border-[#E2E8F0] p-4">
                    <h4 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F2557]">
                      Monthly Attendance Summary
                    </h4>
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      {[
                        { k: 'Pres.', v: payroll.presentDays, c: 'text-[#15803D] bg-[#DCFCE7]' },
                        { k: 'Late', v: payroll.lateMarks, c: 'text-[#B45309] bg-[#FEF3C7]' },
                        { k: 'Half', v: payroll.halfDays, c: 'text-[#C2410C] bg-[#FFEDD5]' },
                        { k: 'Leave', v: payroll.approvedLeaveDays, c: 'text-[#3730A3] bg-[#E0E7FF]' },
                        { k: 'Abs.', v: payroll.unpaidAbsentDays, c: 'text-[#B91C1C] bg-[#FEE2E2]' },
                      ].map((item) => (
                        <div key={item.k} className={`rounded-sm py-2 ${item.c}`}>
                          <div className="font-mono text-sm font-bold">{item.v}</div>
                          <div className="font-mono text-[9px] uppercase">{item.k}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}

              {/* STRICT SALARY PRIVACY SECTION */}
              {canViewFinancials(selectedEmp) ? (
                (() => {
                  const payroll = payrollByEmployeeId[selectedEmp.id]
                  const activeLoans = state.loans.filter(
                    (l) => l.employeeId === selectedEmp.id && l.status === 'Approved'
                  )
                  const totalLoanBal = activeLoans.reduce((s, l) => s + l.remainingBalance, 0)
                  const empIncentives = state.incentives
                    .filter((i) => i.employeeId === selectedEmp.id && i.status === 'Approved')
                    .reduce((s, i) => s + i.amount, 0)

                  return (
                    <div className="space-y-3 rounded-sm border-2 border-[#0F2557] bg-[#F8FAFC] p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F2557]">
                          <ShieldCheck className="h-4 w-4 text-[#16A34A]" /> Confidential Compensation
                        </h4>
                        <span className="rounded-sm bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#15803D]">
                          Authorized
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-sm border border-[#E2E8F0] bg-white p-3">
                          <div className="font-mono text-[9.5px] uppercase text-[#64748B]">Base Salary</div>
                          <div className="mt-1 font-display text-base font-bold text-[#0F2557]">
                            {formatCurrency(selectedEmp.baseSalary)}
                          </div>
                        </div>
                        <div className="rounded-sm border border-[#E2E8F0] bg-white p-3">
                          <div className="font-mono text-[9.5px] uppercase text-[#64748B]">Est. Net Pay</div>
                          <div className="mt-1 font-display text-base font-bold text-[#15803D]">
                            {formatCurrency(payroll?.netPayable || 0)}
                          </div>
                        </div>
                        <div className="rounded-sm border border-[#E2E8F0] bg-white p-3">
                          <div className="flex items-center gap-1 font-mono text-[9.5px] uppercase text-[#64748B]">
                            <Landmark className="h-3 w-3 text-[#DC2626]" /> Loan Balance
                          </div>
                          <div className="mt-1 font-display text-base font-bold text-[#B91C1C]">
                            {formatCurrency(totalLoanBal)}
                          </div>
                          <div className="font-mono text-[9.5px] text-[#64748B]">
                            Next EMI: {formatCurrency(payroll?.loanEmiDeduction || 0)}
                          </div>
                        </div>
                        <div className="rounded-sm border border-[#E2E8F0] bg-white p-3">
                          <div className="flex items-center gap-1 font-mono text-[9.5px] uppercase text-[#64748B]">
                            <Award className="h-3 w-3 text-[#16A34A]" /> Incentives
                          </div>
                          <div className="mt-1 font-display text-base font-bold text-[#15803D]">
                            +{formatCurrency(empIncentives)}
                          </div>
                          <div className="font-mono text-[9.5px] text-[#64748B]">Approved this mo.</div>
                        </div>
                      </div>

                      <div className="rounded-sm border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-[10px] text-[#475569]">
                        Bank A/C: •••• {selectedEmp.bankLast4} • PAN: {selectedEmp.panMasked}
                      </div>
                    </div>
                  )
                })()
              ) : (
                <div className="rounded-sm border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h4 className="mt-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                    Salary &amp; Finance Restricted
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#7F1D1D]">
                    Strict privacy enabled: employees can only view their own salary, loans, EMIs, and incentives.
                    Only the Admin / CEO / Owner can inspect everyone&apos;s financial records.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
