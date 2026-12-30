import React, { useMemo, useState } from 'react'
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  Landmark,
  Plus,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  IT_INCENTIVE_CATEGORIES,
  NON_IT_INCENTIVE_CATEGORIES,
} from '../../data/mockData'
import type { IncentiveFrequency, LoanRecord, LoanType } from '../../types'
import {
  formatCurrency,
  formatDateShort,
  getCurrentMonthKey,
  getNextUpcomingEmi,
  getTodayISO,
} from '../../utils/calculations'
import { InitialsBadge, ModalShell, StatusBadge } from '../ui/Primitives'

export const FinanceHub: React.FC<{
  mode: 'employee' | 'admin'
  initialSubTab?: 'loans' | 'incentives'
}> = ({ mode, initialSubTab = 'loans' }) => {
  const {
    state,
    currentEmployee,
    requestLoan,
    approveLoan,
    rejectLoan,
    markNextEmiPaid,
    finalizeMonthlyEmis,
    addIncentive,
    reviewIncentive,
    notify,
  } = useApp()

  const [subTab, setSubTab] = useState<'loans' | 'incentives'>(initialSubTab)

  // Employee Loan Request Form
  const [loanType, setLoanType] = useState<LoanType>('Salary Advance')
  const [loanAmount, setLoanAmount] = useState('25000')
  const [loanTenure, setLoanTenure] = useState('5')
  const [loanStart, setLoanStart] = useState(getCurrentMonthKey())
  const [loanReason, setLoanReason] = useState('')

  // Admin Loan Approve modal with editable amount & tenure
  const [approveTarget, setApproveTarget] = useState<LoanRecord | null>(null)
  const [adjAmount, setAdjAmount] = useState('')
  const [adjTenure, setAdjTenure] = useState('')
  const [adjNote, setAdjNote] = useState('')

  // EMI Schedule modal
  const [scheduleLoan, setScheduleLoan] = useState<LoanRecord | null>(null)

  // Admin Award Incentive form
  const [awardEmpId, setAwardEmpId] = useState(state.employees[0]?.id || '')
  const [awardCategory, setAwardCategory] = useState(IT_INCENTIVE_CATEGORIES[0])
  const [awardLabel, setAwardLabel] = useState('')
  const [awardMetric, setAwardMetric] = useState('')
  const [awardAmount, setAwardAmount] = useState('3500')
  const [awardFreq, setAwardFreq] = useState<IncentiveFrequency>('One-Time')

  const todayISO = getTodayISO()
  const empMap = useMemo(() => new Map(state.employees.map((e) => [e.id, e])), [state.employees])

  // Scoped loans
  const visibleLoans = useMemo(() => {
    const list =
      mode === 'admin'
        ? state.loans
        : state.loans.filter((l) => l.employeeId === currentEmployee.id)
    return list
  }, [mode, state.loans, currentEmployee.id])

  // Loan stats
  const loanStats = useMemo(() => {
    const disbursed = visibleLoans
      .filter((l) => l.status === 'Approved' || l.status === 'Completed')
      .reduce((s, l) => s + l.approvedAmount, 0)
    const recovered = visibleLoans.reduce((s, l) => s + l.paidAmount, 0)
    const remaining = visibleLoans
      .filter((l) => l.status === 'Approved')
      .reduce((s, l) => s + l.remainingBalance, 0)
    const pendingCount = visibleLoans.filter((l) => l.status === 'Pending').length

    let nextEmiAmount = 0
    let nextEmiDue = 'None due'
    visibleLoans
      .filter((l) => l.status === 'Approved')
      .forEach((l) => {
        const next = getNextUpcomingEmi(l)
        if (next) {
          nextEmiAmount += next.emiAmount
          if (nextEmiDue === 'None due') nextEmiDue = next.monthLabel
        }
      })

    const pctRepaid = disbursed > 0 ? Math.min(100, Math.round((recovered / disbursed) * 100)) : 0
    return { disbursed, recovered, remaining, pendingCount, nextEmiAmount, nextEmiDue, pctRepaid }
  }, [visibleLoans])

  // Scoped incentives
  const visibleIncentives = useMemo(() => {
    return mode === 'admin'
      ? state.incentives
      : state.incentives.filter((i) => i.employeeId === currentEmployee.id)
  }, [mode, state.incentives, currentEmployee.id])

  const incStats = useMemo(() => {
    const todayTotal = visibleIncentives
      .filter((i) => i.date === todayISO && i.status === 'Approved')
      .reduce((s, i) => s + i.amount, 0)
    const monthApproved = visibleIncentives
      .filter((i) => i.status === 'Approved')
      .reduce((s, i) => s + i.amount, 0)
    const pendingTotal = visibleIncentives
      .filter((i) => i.status === 'Pending')
      .reduce((s, i) => s + i.amount, 0)
    const pendingCount = visibleIncentives.filter((i) => i.status === 'Pending').length
    return { todayTotal, monthApproved, pendingTotal, pendingCount }
  }, [visibleIncentives, todayISO])

  const selectedAwardEmp = empMap.get(awardEmpId) || state.employees[0]
  const categoryOptions =
    selectedAwardEmp?.department === 'Non-IT'
      ? NON_IT_INCENTIVE_CATEGORIES
      : IT_INCENTIVE_CATEGORIES

  const handleLoanRequest = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number(loanAmount)
    const ten = Number(loanTenure)
    if (!amt || amt < 1000 || !loanReason.trim()) {
      notify('error', 'Complete Loan Details', 'Enter a valid amount (min ₹1,000) and purpose.')
      return
    }
    requestLoan({
      type: loanType,
      amount: amt,
      tenureMonths: ten || 3,
      startMonth: loanStart,
      reason: loanReason,
    })
    setLoanReason('')
  }

  const openApproveModal = (loan: LoanRecord) => {
    setApproveTarget(loan)
    setAdjAmount(String(loan.requestedAmount))
    setAdjTenure(String(loan.tenureMonths))
    setAdjNote('Approved at 0% interest; EMI auto-deducted from monthly payroll.')
  }

  const confirmLoanApproval = (e: React.FormEvent) => {
    e.preventDefault()
    if (!approveTarget) return
    const amt = Number(adjAmount)
    const ten = Number(adjTenure)
    if (!amt || amt < 1000 || !ten || ten < 1) return
    approveLoan({
      loanId: approveTarget.id,
      approvedAmount: amt,
      tenureMonths: ten,
      adminNote: adjNote,
    })
    setApproveTarget(null)
  }

  const handleAwardIncentive = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAwardEmp || !awardLabel.trim() || Number(awardAmount) <= 0) {
      notify('error', 'Complete Incentive Form', 'Select staff, description, and amount.')
      return
    }
    addIncentive({
      employeeId: selectedAwardEmp.id,
      department: selectedAwardEmp.department,
      date: getTodayISO(),
      category: awardCategory,
      label: awardLabel.trim(),
      metricValue: awardMetric.trim() || awardCategory,
      amount: Number(awardAmount),
      type:
        awardCategory.includes('Daily') || awardCategory.includes('Edit')
          ? 'Daily Target'
          : awardCategory.includes('Conversion')
          ? 'Commission'
          : 'Bonus',
      frequency: awardFreq,
      status: 'Approved',
    })
    setAwardLabel('')
    setAwardMetric('')
  }

  const liveScheduleLoan = scheduleLoan
    ? state.loans.find((l) => l.id === scheduleLoan.id) || scheduleLoan
    : null

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Finance Hub Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#0F2557]">
            {mode === 'admin' ? 'Loans, EMIs & Incentives Ledger' : 'My Finance Hub'}
          </h2>
          <p className="font-mono text-[11px] text-[#64748B]">
            {mode === 'admin'
              ? 'Approve loans, adjust tenure/EMIs, finalize monthly payroll deductions & award bonuses.'
              : 'Track salary advances, automated EMI schedule & monthly performance incentives.'}
          </p>
        </div>

        <div className="flex rounded-sm border border-[#CBD5E1] bg-white p-1 shadow-[0_2px_0_#E2E8F0]">
          <button
            type="button"
            onClick={() => setSubTab('loans')}
            className={`flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
              subTab === 'loans'
                ? 'bg-[#0F2557] text-white'
                : 'text-[#475569] hover:text-[#0F2557]'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            {mode === 'admin' ? 'Loans & EMIs' : 'My Loans'}
            {loanStats.pendingCount > 0 && (
              <span className="rounded-sm bg-[#D97706] px-1 text-[9px] text-white">
                {loanStats.pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('incentives')}
            className={`flex items-center gap-1.5 rounded-sm px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
              subTab === 'incentives'
                ? 'bg-[#0F2557] text-white'
                : 'text-[#475569] hover:text-[#0F2557]'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            {mode === 'admin' ? 'Award Incentives' : 'My Incentives'}
            {incStats.pendingCount > 0 && (
              <span className="rounded-sm bg-[#16A34A] px-1 text-[9px] text-white">
                {incStats.pendingCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ===== SUB-TAB: LOANS & EMIs ===== */}
      {subTab === 'loans' && (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="cred-card rounded-sm border-t-2 border-t-[#0F2557] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                {mode === 'admin' ? 'Total Loans Disbursed' : 'Total Loan Disbursed'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#0F2557]">
                {formatCurrency(loanStats.disbursed)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {visibleLoans.filter((l) => l.status === 'Approved' || l.status === 'Completed').length} loan(s)
              </div>
            </div>

            <div className="cred-card rounded-sm border-t-2 border-t-[#16A34A] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                {mode === 'admin' ? 'Total Recovered' : 'Next EMI Due'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#15803D]">
                {mode === 'admin'
                  ? formatCurrency(loanStats.recovered)
                  : formatCurrency(loanStats.nextEmiAmount)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {mode === 'admin' ? `${loanStats.pctRepaid}% recovered` : `Due: ${loanStats.nextEmiDue}`}
              </div>
            </div>

            <div className="cred-card rounded-sm border-t-2 border-t-[#DC2626] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                {mode === 'admin' ? 'Total Pending Balance' : 'Remaining Balance'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#B91C1C]">
                {formatCurrency(loanStats.remaining)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {mode === 'admin'
                  ? `EMIs Due This Mo.: ${formatCurrency(loanStats.nextEmiAmount)}`
                  : 'Auto-linked to payroll'}
              </div>
            </div>
          </div>

          {/* Repayment Progress Bar */}
          <div className="cred-card rounded-sm p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-display font-bold uppercase tracking-wider text-[#0F2557]">
                {mode === 'admin' ? 'Company Loan Recovery Progress' : 'My Repayment Progress'}
              </span>
              <span className="font-mono font-bold text-[#15803D]">
                {loanStats.pctRepaid}% Repaid ({formatCurrency(loanStats.recovered)} /{' '}
                {formatCurrency(loanStats.disbursed)})
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-sm bg-[#E2E8F0]">
              <div
                className="h-full bg-gradient-to-r from-[#0F2557] to-[#16A34A] transition-all duration-500"
                style={{ width: `${loanStats.pctRepaid}%` }}
              />
            </div>
            {mode === 'admin' && loanStats.nextEmiAmount > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                <span className="font-mono text-[11px] text-[#475569]">
                  Finalize this month&apos;s payroll to auto-deduct{' '}
                  <strong className="text-[#0F2557]">{formatCurrency(loanStats.nextEmiAmount)}</strong>{' '}
                  across all active loans.
                </span>
                <button
                  type="button"
                  onClick={finalizeMonthlyEmis}
                  className="cred-btn-gold flex items-center gap-1.5 rounded-sm px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Finalize Month EMIs Paid
                </button>
              </div>
            )}
          </div>

          <div className={`grid grid-cols-1 gap-5 ${mode === 'employee' ? 'lg:grid-cols-12' : ''}`}>
            {/* Employee Request Form */}
            {mode === 'employee' && (
              <form onSubmit={handleLoanRequest} className="cred-card-gold space-y-4 rounded-sm p-5 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#0F2557]">
                    Request Loan / Advance
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['Salary Advance', 'Loan'] as LoanType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLoanType(t)}
                      className={`rounded-sm border py-2 font-mono text-[10px] font-bold uppercase transition ${
                        loanType === t
                          ? 'border-[#0F2557] bg-[#0F2557] text-white'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                      Amount (INR)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={500}
                      required
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(e.target.value)}
                      className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                      Tenure (Months)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      required
                      value={loanTenure}
                      onChange={(e) => setLoanTenure(e.target.value)}
                      className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    EMI Start Month
                  </label>
                  <input
                    type="month"
                    value={loanStart}
                    onChange={(e) => setLoanStart(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="rounded-sm border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 font-mono text-[11px] text-[#0F2557]">
                  Estimated Monthly EMI:{' '}
                  <strong>
                    {formatCurrency((Number(loanAmount) || 0) / Math.max(1, Number(loanTenure) || 1))}
                    /mo
                  </strong>{' '}
                  (0% interest)
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Reason / Purpose *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={loanReason}
                    onChange={(e) => setLoanReason(e.target.value)}
                    placeholder="Briefly describe the purpose..."
                    className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="cred-btn-gold w-full rounded-sm py-3 font-display text-xs font-bold uppercase tracking-[0.12em]"
                >
                  Submit {loanType} Request
                </button>
              </form>
            )}

            {/* Loan History / Admin Approvals Table */}
            <div className={`cred-card overflow-hidden rounded-sm ${mode === 'employee' ? 'lg:col-span-7' : ''}`}>
              <div className="border-b border-[#E2E8F0] px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F2557]">
                {mode === 'admin' ? 'Loan Approvals & Active Ledger' : 'My Loan History'} ({visibleLoans.length})
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {visibleLoans.map((loan) => {
                  const emp = empMap.get(loan.employeeId)
                  const nextEmi = getNextUpcomingEmi(loan)
                  const pct =
                    loan.approvedAmount > 0
                      ? Math.round((loan.paidAmount / loan.approvedAmount) * 100)
                      : 0
                  return (
                    <div key={loan.id} className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {mode === 'admin' && emp && (
                            <InitialsBadge
                              name={emp.name}
                              size="sm"
                              accent={emp.department === 'IT' ? 'navy' : 'emerald'}
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-[#0F172A]">
                                {mode === 'admin' ? emp?.name || 'Employee' : loan.type}
                              </span>
                              {mode === 'admin' && (
                                <span className="font-mono text-[10px] text-[#64748B]">
                                  {loan.type}
                                </span>
                              )}
                              <StatusBadge label={loan.status} />
                            </div>
                            <p className="mt-1 text-xs text-[#475569]">{loan.reason}</p>
                            <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#64748B]">
                              <span>
                                Req: <strong className="text-[#0F172A]">{formatCurrency(loan.requestedAmount)}</strong>
                              </span>
                              {loan.approvedAmount > 0 && (
                                <span>
                                  Appr: <strong className="text-[#0F2557]">{formatCurrency(loan.approvedAmount)}</strong>
                                </span>
                              )}
                              <span>Tenure: {loan.tenureMonths} mo</span>
                              <span>EMI: {formatCurrency(loan.emiAmount)}/mo</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {loan.status === 'Pending' && mode === 'admin' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openApproveModal(loan)}
                                className="flex items-center gap-1 rounded-sm bg-[#16A34A] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white hover:brightness-105"
                              >
                                <Check className="h-3.5 w-3.5" /> Adjust &amp; Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectLoan(loan.id)}
                                className="flex items-center gap-1 rounded-sm border border-[#FCA5A5] bg-[#FEE2E2] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[#B91C1C]"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {(loan.status === 'Approved' || loan.status === 'Completed') && (
                            <button
                              type="button"
                              onClick={() => setScheduleLoan(loan)}
                              className="cred-btn-dark flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-mono text-[10px] font-bold uppercase"
                            >
                              <Eye className="h-3.5 w-3.5" /> EMI Schedule
                            </button>
                          )}
                        </div>
                      </div>

                      {(loan.status === 'Approved' || loan.status === 'Completed') && (
                        <div>
                          <div className="mb-1 flex justify-between font-mono text-[10px]">
                            <span className="text-[#15803D]">
                              Paid: {formatCurrency(loan.paidAmount)} ({pct}%)
                            </span>
                            <span className="text-[#B91C1C]">
                              Rem: {formatCurrency(loan.remainingBalance)}
                              {nextEmi ? ` • Next: ${nextEmi.monthLabel}` : ''}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-sm bg-[#E2E8F0]">
                            <div
                              className="h-full bg-[#16A34A] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
                {visibleLoans.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#64748B]">
                    No loan or salary advance records found.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== SUB-TAB: INCENTIVES, BONUSES & DAILY EARNINGS ===== */}
      {subTab === 'incentives' && (
        <div className="space-y-5">
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="cred-card rounded-sm border-t-2 border-t-[#16A34A] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                Today&apos;s Incentive
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#15803D]">
                +{formatCurrency(incStats.todayTotal)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">Approved today</div>
            </div>
            <div className="cred-card rounded-sm border-t-2 border-t-[#0F2557] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                {mode === 'admin' ? 'Total Awarded (This Mo.)' : 'Earned This Month'}
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#0F2557]">
                +{formatCurrency(incStats.monthApproved)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#15803D]">Linked to Payroll &amp; PDF Slip</div>
            </div>
            <div className="cred-card rounded-sm border-t-2 border-t-[#D97706] p-4">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                Pending Approvals
              </div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#B45309]">
                {formatCurrency(incStats.pendingTotal)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">
                {incStats.pendingCount} awaiting sign-off
              </div>
            </div>
          </div>

          <div className={`grid grid-cols-1 gap-5 ${mode === 'admin' ? 'lg:grid-cols-12' : ''}`}>
            {/* Admin Quick Award Incentive Form */}
            {mode === 'admin' && (
              <form onSubmit={handleAwardIncentive} className="cred-card-gold space-y-4 rounded-sm p-5 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#0F2557]" />
                  <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[#0F2557]">
                    Award Incentive / Bonus
                  </h3>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Select Employee
                  </label>
                  <select
                    value={awardEmpId}
                    onChange={(e) => {
                      setAwardEmpId(e.target.value)
                      const emp = empMap.get(e.target.value)
                      setAwardCategory(
                        emp?.department === 'Non-IT'
                          ? NON_IT_INCENTIVE_CATEGORIES[0]
                          : IT_INCENTIVE_CATEGORIES[0]
                      )
                    }}
                    className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                  >
                    {state.employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.employeeCode} • {e.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    {selectedAwardEmp?.department} Category
                  </label>
                  <select
                    value={awardCategory}
                    onChange={(e) => setAwardCategory(e.target.value)}
                    className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Reason / Achievement *
                  </label>
                  <input
                    type="text"
                    required
                    value={awardLabel}
                    onChange={(e) => setAwardLabel(e.target.value)}
                    placeholder={
                      selectedAwardEmp?.department === 'IT'
                        ? 'e.g. Shipped AI Calling v3 Ahead of Deadline'
                        : 'e.g. 150 Calls + 12 Qualified Leads'
                    }
                    className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                      Amount (INR) *
                    </label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={awardAmount}
                      onChange={(e) => setAwardAmount(e.target.value)}
                      className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                      Frequency
                    </label>
                    <select
                      value={awardFreq}
                      onChange={(e) => setAwardFreq(e.target.value as IncentiveFrequency)}
                      className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                    >
                      <option value="One-Time">One-Time</option>
                      <option value="Recurring">Recurring</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                    Metric / Proof Note
                  </label>
                  <input
                    type="text"
                    value={awardMetric}
                    onChange={(e) => setAwardMetric(e.target.value)}
                    placeholder="e.g. Sprint #15 or 14 Closures"
                    className="cred-input w-full rounded-sm px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
                >
                  <TrendingUp className="h-4 w-4" /> Award &amp; Link to Payroll
                </button>
              </form>
            )}

            {/* Itemized Incentives Breakdown */}
            <div className={`cred-card overflow-hidden rounded-sm ${mode === 'admin' ? 'lg:col-span-7' : ''}`}>
              <div className="border-b border-[#E2E8F0] px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0F2557]">
                {mode === 'admin' ? 'All IT & Non-IT Incentives' : 'My Incentives Breakdown'} ({visibleIncentives.length})
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {visibleIncentives.map((inc) => {
                  const emp = empMap.get(inc.employeeId)
                  return (
                    <div
                      key={inc.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[#F8FAFC]"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        {mode === 'admin' && emp && (
                          <InitialsBadge
                            name={emp.name}
                            size="sm"
                            accent={emp.department === 'IT' ? 'navy' : 'emerald'}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-display text-sm font-bold text-[#0F172A]">
                              {inc.label}
                            </span>
                            <StatusBadge label={inc.status} />
                            <StatusBadge label={inc.frequency} dot={false} />
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                            {mode === 'admin' && emp ? `${emp.name} (${emp.department}) • ` : ''}
                            {inc.category} • {formatDateShort(inc.date)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#475569]">{inc.metricValue}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-base font-bold text-[#15803D]">
                          +{formatCurrency(inc.amount)}
                        </span>
                        {mode === 'admin' && inc.status === 'Pending' && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => reviewIncentive(inc.id, 'Approved')}
                              className="rounded-sm bg-[#16A34A] px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase text-white"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewIncentive(inc.id, 'Rejected')}
                              className="rounded-sm border border-[#FCA5A5] bg-[#FEE2E2] px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase text-[#B91C1C]"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Adjust & Approve Loan Modal */}
      <ModalShell
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Adjust & Approve Loan"
        subtitle={
          approveTarget
            ? `${empMap.get(approveTarget.employeeId)?.name || ''} • ${approveTarget.type}`
            : undefined
        }
        maxWidth="max-w-md"
      >
        {approveTarget && (
          <form onSubmit={confirmLoanApproval} className="space-y-4">
            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
              <strong className="text-[#0F172A]">Requested:</strong>{' '}
              {formatCurrency(approveTarget.requestedAmount)} for {approveTarget.tenureMonths} mo —{' '}
              <em>&ldquo;{approveTarget.reason}&rdquo;</em>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Approved Amount (INR)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                  Tenure (Months)
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  required
                  value={adjTenure}
                  onChange={(e) => setAdjTenure(e.target.value)}
                  className="cred-input w-full rounded-sm px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>
            <div className="rounded-sm border border-[#86EFAC] bg-[#DCFCE7] px-3 py-2 font-mono text-[11px] font-bold text-[#15803D]">
              Auto-Generated EMI:{' '}
              {formatCurrency((Number(adjAmount) || 0) / Math.max(1, Number(adjTenure) || 1))}/month
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                Approval Note
              </label>
              <input
                type="text"
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
                className="cred-input w-full rounded-sm px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-sm bg-[#16A34A] py-3 font-display text-xs font-bold uppercase tracking-wider text-white shadow-[0_3px_0_#14532D] hover:brightness-105"
            >
              Approve &amp; Generate EMI Schedule
            </button>
          </form>
        )}
      </ModalShell>

      {/* EMI Repayment Schedule Modal */}
      <ModalShell
        open={Boolean(liveScheduleLoan)}
        onClose={() => setScheduleLoan(null)}
        title="Automated EMI Repayment Schedule"
        subtitle={
          liveScheduleLoan
            ? `${empMap.get(liveScheduleLoan.employeeId)?.name || ''} • ${liveScheduleLoan.type} • ${formatCurrency(liveScheduleLoan.approvedAmount)}`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        {liveScheduleLoan && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="font-mono text-[9.5px] uppercase text-[#64748B]">Approved</div>
                <div className="font-display text-lg font-bold text-[#0F2557]">
                  {formatCurrency(liveScheduleLoan.approvedAmount)}
                </div>
              </div>
              <div className="rounded-sm border border-[#86EFAC] bg-[#DCFCE7] p-3">
                <div className="font-mono text-[9.5px] uppercase text-[#15803D]">Paid / Deducted</div>
                <div className="font-display text-lg font-bold text-[#15803D]">
                  {formatCurrency(liveScheduleLoan.paidAmount)}
                </div>
              </div>
              <div className="rounded-sm border border-[#FCA5A5] bg-[#FEE2E2] p-3">
                <div className="font-mono text-[9.5px] uppercase text-[#B91C1C]">Remaining</div>
                <div className="font-display text-lg font-bold text-[#B91C1C]">
                  {formatCurrency(liveScheduleLoan.remainingBalance)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-sm border border-[#E2E8F0]">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[9.5px] uppercase text-[#64748B]">
                  <tr>
                    <th className="px-2.5 py-2">#</th>
                    <th className="px-2.5 py-2">Month</th>
                    <th className="px-2.5 py-2">EMI</th>
                    <th className="hidden px-2.5 py-2 sm:table-cell">Principal</th>
                    <th className="px-2.5 py-2">Balance</th>
                    <th className="px-2.5 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {liveScheduleLoan.schedule.map((row) => (
                    <tr key={row.installmentNumber} className="hover:bg-[#F8FAFC]">
                      <td className="px-2.5 py-2 font-mono font-bold text-[#0F2557]">
                        {row.installmentNumber}/{liveScheduleLoan.tenureMonths}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-[#334155] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="hidden h-3 w-3 text-[#64748B] sm:inline" /> {row.monthLabel}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 font-mono font-semibold text-[#0F172A] whitespace-nowrap">
                        {formatCurrency(row.emiAmount)}
                      </td>
                      <td className="hidden px-2.5 py-2 font-mono text-[#475569] sm:table-cell whitespace-nowrap">
                        {formatCurrency(row.principalDeducted)}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-[#B91C1C] whitespace-nowrap">
                        {formatCurrency(row.remainingBalance)}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        <StatusBadge label={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {mode === 'admin' && liveScheduleLoan.status === 'Approved' && (
              <button
                type="button"
                onClick={() => markNextEmiPaid(liveScheduleLoan.id)}
                className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
              >
                <CheckCircle2 className="h-4 w-4" /> Mark Next Upcoming EMI as Deducted
              </button>
            )}
          </div>
        )}
      </ModalShell>
    </div>
  )
}
