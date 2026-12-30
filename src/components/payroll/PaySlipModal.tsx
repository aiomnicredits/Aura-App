import React from 'react'
import { Download, Printer, ShieldCheck } from 'lucide-react'
import type { OfficeSettings, PayrollSummary } from '../../types'
import { formatCurrency, formatDateShort } from '../../utils/calculations'
import { downloadSalarySlipPDF } from '../../utils/exports'
import { AuraWorksMark, ModalShell, StatusBadge } from '../ui/Primitives'

interface PaySlipModalProps {
  open: boolean
  onClose: () => void
  payroll: PayrollSummary | null
  settings: OfficeSettings
  onDownloaded?: () => void
}

export const PaySlipModal: React.FC<PaySlipModalProps> = ({
  open,
  onClose,
  payroll,
  settings,
  onDownloaded,
}) => {
  if (!payroll) return null
  const { employee } = payroll

  const handleDownload = () => {
    downloadSalarySlipPDF(payroll, settings)
    onDownloaded?.()
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Official Salary Slip Preview"
      subtitle={`${employee.name} • ${payroll.monthLabel}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Luxury Slip Card */}
        <div className="overflow-hidden rounded-sm border border-[#0F2557]/40 bg-[#FFFFFF]">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#16A34A] bg-[#0F2557] px-5 py-4">
            <div className="flex items-center gap-3">
              <AuraWorksMark size={42} inverted />
              <div>
                <div className="font-display text-base font-bold tracking-[0.14em] text-white">
                  {settings.companyName}
                </div>
                <div className="font-mono text-[10px] text-blue-200">
                  {settings.officeName}
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono text-[10px] uppercase tracking-widest text-blue-200">
                Payslip Period
              </div>
              <div className="font-display text-sm font-bold uppercase text-white">
                {payroll.monthLabel}
              </div>
            </div>
          </div>

          {/* Employee meta */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 border-b border-[#E2E8F0] bg-[#FFFFFF] px-5 py-4 text-xs sm:grid-cols-4">
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Employee</span>
              <span className="font-semibold text-[#0F172A]">{employee.name}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Emp Code</span>
              <span className="font-mono font-semibold text-[#0F2557]">{employee.employeeCode}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Department</span>
              <StatusBadge label={employee.department} dot={false} className="mt-0.5" />
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Joined</span>
              <span className="font-mono text-[#334155]">{formatDateShort(employee.joinDate)}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Designation</span>
              <span className="text-[#334155]">{employee.designation}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">PAN</span>
              <span className="font-mono text-[#334155]">{employee.panMasked}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Bank A/C</span>
              <span className="font-mono text-[#334155]">•••• {employee.bankLast4}</span>
            </div>
            <div>
              <span className="block font-mono text-[9.5px] uppercase text-[#64748B]">Per-Day Rate</span>
              <span className="font-mono text-[#334155]">{formatCurrency(payroll.perDaySalary)}</span>
            </div>
          </div>

          {/* Attendance summary */}
          <div className="grid grid-cols-3 gap-2 border-b border-[#E2E8F0] px-5 py-3 sm:grid-cols-6">
            {[
              { k: 'Work Days', v: payroll.workingDays, c: 'text-[#0F172A]' },
              { k: 'Present', v: payroll.presentDays, c: 'text-[#16A34A]' },
              { k: 'Appr. Leave', v: payroll.approvedLeaveDays, c: 'text-[#3730A3]' },
              { k: 'Late Marks', v: payroll.lateMarks, c: 'text-[#D97706]' },
              { k: 'Half Days', v: payroll.halfDays, c: 'text-[#B45309]' },
              { k: 'Unpaid Abs.', v: payroll.unpaidAbsentDays, c: 'text-[#DC2626]' },
            ].map((item) => (
              <div key={item.k} className="rounded-sm border border-[#E2E8F0] bg-[#FFFFFF] py-2 text-center">
                <div className={`font-mono text-sm font-bold ${item.c}`}>{item.v}</div>
                <div className="font-mono text-[9px] uppercase text-[#64748B]">{item.k}</div>
              </div>
            ))}
          </div>

          {/* Earnings vs Deductions */}
          <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#15803D]">
                Earnings Breakdown
              </div>
              <div className="space-y-2 text-xs">
                <Row label="Basic Salary (58%)" value={formatCurrency(payroll.baseEarned)} />
                <Row label="HRA Allowance (24%)" value={formatCurrency(payroll.hraAllowance)} />
                <Row label="Special Allowance" value={formatCurrency(payroll.specialAllowance)} />
                <Row
                  label="Performance Incentive / Bonus"
                  value={formatCurrency(payroll.incentivesTotal)}
                  accent="text-[#15803D]"
                />
                <div className="flex items-center justify-between border-t border-[#CBD5E1] pt-2.5 font-bold">
                  <span className="text-[#0F172A]">Gross Earnings</span>
                  <span className="font-mono text-[#15803D]">{formatCurrency(payroll.grossEarnings)}</span>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#B91C1C]">
                Deductions
              </div>
              <div className="space-y-2 text-xs">
                <Row label="Late-Mark Penalty" value={formatCurrency(payroll.lateDeduction)} />
                <Row label="Half-Day Deduction" value={formatCurrency(payroll.halfDayDeduction)} />
                <Row label="Unpaid Absence" value={formatCurrency(payroll.unpaidLeaveDeduction)} />
                {payroll.activeEmiLines.length > 0 ? (
                  payroll.activeEmiLines.map((line) => (
                    <Row
                      key={line.loanId}
                      label={line.label}
                      value={formatCurrency(line.amount)}
                      accent="text-[#B91C1C]"
                    />
                  ))
                ) : (
                  <Row label="Loan EMI Deduction" value={formatCurrency(0)} />
                )}
                <Row label="PF & Prof. Tax (6%)" value={formatCurrency(payroll.pfTaxDeduction)} />
                <div className="flex items-center justify-between border-t border-[#CBD5E1] pt-2.5 font-bold">
                  <span className="text-[#0F172A]">Total Deductions</span>
                  <span className="font-mono text-[#B91C1C]">-{formatCurrency(payroll.totalDeductions)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Net Payable Hero Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#0F2557]/40 bg-gradient-to-r from-[#EFF6FF] via-[#FFFFFF] to-[#EFF6FF] px-5 py-4">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#0F2557]">
                <ShieldCheck className="h-3.5 w-3.5" /> Net Payable Salary
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#475569]">
                Reimbursed expenses settled separately: {formatCurrency(payroll.reimbursedExpenses)}
              </div>
            </div>
            <div className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
              {formatCurrency(payroll.netPayable)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleDownload}
            className="cred-btn-gold flex flex-1 items-center justify-center gap-2 rounded-sm py-3 font-display text-xs font-bold uppercase tracking-[0.12em]"
          >
            <Download className="h-4 w-4" />
            Download Official PDF Pay Slip
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cred-btn-dark flex items-center justify-center gap-2 rounded-sm px-5 py-3 font-display text-xs font-bold uppercase tracking-wider"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

const Row: React.FC<{ label: string; value: string; accent?: string }> = ({
  label,
  value,
  accent = 'text-[#1E293B]',
}) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-[#475569]">{label}</span>
    <span className={`font-mono font-semibold ${accent}`}>{value}</span>
  </div>
)
