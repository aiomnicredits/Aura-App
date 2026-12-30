import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type {
  AttendanceRecord,
  Employee,
  ExpenseClaim,
  IncentiveEntry,
  LeaveRequest,
  OfficeSettings,
  PayrollSummary,
} from '../types'
import { formatDateShort, formatHours } from './calculations'

function pdfCurrency(amount: number): string {
  // jsPDF built-in Helvetica lacks the ₹ glyph, so use INR formatting for crisp rendering
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | undefined | null>>
) {
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ]
  downloadBlob('\uFEFF' + lines.join('\r\n'), filename, 'text/csv;charset=utf-8;')
}

/**
 * Generates and downloads an executive dark-accented PDF Salary Slip (Pay Slip).
 */
export function downloadSalarySlipPDF(
  payroll: PayrollSummary,
  settings: OfficeSettings
) {
  const { employee } = payroll
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Header navy blue bar
  doc.setFillColor(15, 37, 87)
  doc.rect(0, 0, 210, 40, 'F')

  // Active green accent strip
  doc.setFillColor(22, 163, 74)
  doc.rect(0, 40, 210, 2.2, 'F')

  // Company geometric logo mark (rounded tile + A chevron + active green node)
  doc.setFillColor(255, 255, 255)
  doc.roundedRect(14, 10, 18, 18, 3, 3, 'F')
  doc.setFillColor(15, 37, 87)
  doc.triangle(23, 13.8, 17.8, 24.5, 20.5, 24.5, 'F')
  doc.triangle(23, 13.8, 28.2, 24.5, 25.5, 24.5, 'F')
  doc.rect(20.2, 20.8, 5.6, 1.8, 'F')
  doc.setFillColor(22, 163, 74)
  doc.circle(28.5, 13.2, 1.8, 'F')

  // Title
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.text(settings.companyName, 38, 18)
  doc.setTextColor(15, 37, 87)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('PRIVATE & CONFIDENTIAL • OFFICIAL SALARY SLIP', 38, 25)
  doc.setTextColor(170, 170, 170)
  doc.setFontSize(8.5)
  doc.text(settings.officeAddress, 38, 31)

  // Pay period box on right
  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text('PAYSLIP FOR', 196, 17, { align: 'right' })
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(12)
  doc.text(payroll.monthLabel.toUpperCase(), 196, 24, { align: 'right' })
  doc.setTextColor(160, 160, 160)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 196, 30, {
    align: 'right',
  })

  // Employee Info Grid
  autoTable(doc, {
    startY: 50,
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      lineColor: [220, 220, 220],
      textColor: [25, 25, 25],
    },
    headStyles: {
      fillColor: [22, 22, 22],
      textColor: [15, 37, 87],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    head: [['EMPLOYEE DETAILS', 'VALUE', 'EMPLOYMENT & BANK', 'VALUE']],
    body: [
      ['Employee Name', employee.name, 'Employee Code', employee.employeeCode],
      ['Department', `${employee.department} Staff`, 'Designation', employee.designation],
      ['Phone', `+91 ${employee.phone}`, 'Date of Joining', formatDateShort(employee.joinDate)],
      ['PAN Number', employee.panMasked, 'Bank Account', `XXXX XXXX ${employee.bankLast4}`],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [247, 245, 238], cellWidth: 36 },
      2: { fontStyle: 'bold', fillColor: [247, 245, 238], cellWidth: 38 },
    },
  })

  // Attendance Summary strip
  const afterInfoY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: afterInfoY,
    theme: 'grid',
    styles: { fontSize: 9, halign: 'center', cellPadding: 3.5 },
    headStyles: {
      fillColor: [30, 30, 30],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    head: [[
      'WORKING DAYS',
      'PRESENT DAYS',
      'APPROVED LEAVE',
      'LATE MARKS',
      'HALF DAYS',
      'UNPAID ABSENT',
    ]],
    body: [[
      payroll.workingDays,
      payroll.presentDays,
      payroll.approvedLeaveDays,
      payroll.lateMarks,
      payroll.halfDays,
      payroll.unpaidAbsentDays,
    ]],
  })

  // Earnings & Deductions side-by-side
  const afterAttY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  autoTable(doc, {
    startY: afterAttY,
    theme: 'grid',
    styles: { fontSize: 9.2, cellPadding: 3.8, textColor: [20, 20, 20] },
    headStyles: {
      fillColor: [16, 16, 16],
      textColor: [15, 37, 87],
      fontSize: 8.8,
      fontStyle: 'bold',
    },
    head: [['EARNINGS', 'AMOUNT', 'DEDUCTIONS', 'AMOUNT']],
    body: (() => {
      const emiRows: Array<[string, string]> = payroll.activeEmiLines.length
        ? payroll.activeEmiLines.map((l) => [l.label, pdfCurrency(l.amount)])
        : [['Loan EMI Deduction', pdfCurrency(0)]]
      const earnings: Array<[string, string]> = [
        ['Basic Salary (58%)', pdfCurrency(payroll.baseEarned)],
        ['House Rent Allowance', pdfCurrency(payroll.hraAllowance)],
        ['Special Allowance', pdfCurrency(payroll.specialAllowance)],
        ['Performance Incentive / Bonus', pdfCurrency(payroll.incentivesTotal)],
      ]
      const deductions: Array<[string, string]> = [
        ['Late-Mark Deduction', pdfCurrency(payroll.lateDeduction)],
        ['Half-Day Deduction', pdfCurrency(payroll.halfDayDeduction)],
        ['Unpaid Absence', pdfCurrency(payroll.unpaidLeaveDeduction)],
        ...emiRows,
        ['PF & Prof. Tax (Est.)', pdfCurrency(payroll.pfTaxDeduction)],
      ]
      const maxLen = Math.max(earnings.length, deductions.length)
      const combined: Array<Array<string | { content: string; styles: { fontStyle: 'bold'; fillColor: [number, number, number]; textColor?: [number, number, number] } }>> = []
      for (let i = 0; i < maxLen; i++) {
        combined.push([
          earnings[i]?.[0] || '',
          earnings[i]?.[1] || '',
          deductions[i]?.[0] || '',
          deductions[i]?.[1] || '',
        ])
      }
      combined.push([
        { content: 'GROSS EARNINGS', styles: { fontStyle: 'bold', fillColor: [242, 249, 245] } },
        { content: pdfCurrency(payroll.grossEarnings), styles: { fontStyle: 'bold', fillColor: [242, 249, 245], textColor: [21, 128, 61] } },
        { content: 'TOTAL DEDUCTIONS', styles: { fontStyle: 'bold', fillColor: [254, 242, 242] } },
        { content: pdfCurrency(payroll.totalDeductions), styles: { fontStyle: 'bold', fillColor: [254, 242, 242], textColor: [185, 28, 28] } },
      ])
      return combined
    })(),
    columnStyles: {
      1: { halign: 'right' },
      3: { halign: 'right' },
    },
  })

  // Net Payable luxury box
  const netY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12
  doc.setFillColor(14, 14, 14)
  doc.roundedRect(14, netY, 182, 28, 3, 3, 'F')
  doc.setDrawColor(15, 37, 87)
  doc.setLineWidth(0.7)
  doc.roundedRect(14, netY, 182, 28, 3, 3, 'S')

  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text('NET PAYABLE SALARY', 22, netY + 11)
  doc.setTextColor(180, 180, 180)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.2)
  doc.text(
    `Plus Reimbursed Expenses (Separate Transfer): ${pdfCurrency(payroll.reimbursedExpenses)}`,
    22,
    netY + 19
  )

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text(pdfCurrency(payroll.netPayable), 188, netY + 17, { align: 'right' })

  // Rule note & Footer
  doc.setTextColor(95, 95, 95)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(
    `Attendance Policy Applied: Shift ${settings.shiftStart}-${settings.shiftEnd} | Grace ${settings.gracePeriodMinutes}m | ${settings.lateMarksPerHalfDayDeduction} Late Marks = 0.5 Day Deduction | Geo-Fence ${settings.allowedRadiusMeters}m.`,
    14,
    netY + 40
  )

  doc.setDrawColor(220, 220, 220)
  doc.line(14, 270, 196, 270)
  doc.setFontSize(7.8)
  doc.setTextColor(120, 120, 120)
  doc.text(
    'This is a computer-generated payslip issued by AuraWorks HRM, Finance & Payroll System. No signature required.',
    105,
    277,
    { align: 'center' }
  )

  const safeName = employee.name.replace(/\s+/g, '_')
  doc.save(`AuraWorks_Payslip_${safeName}_${payroll.monthLabel.replace(/\s+/g, '_')}.pdf`)
}

export function downloadAttendanceReport(
  format: 'csv' | 'pdf',
  records: AttendanceRecord[],
  employees: Employee[],
  settings: OfficeSettings
) {
  const empMap = new Map(employees.map((e) => [e.id, e]))
  const headers = ['Date', 'Code', 'Employee', 'Dept', 'Status', 'Check-In', 'Check-Out', 'Hours', 'Late (m)', 'GPS Dist (m)']
  const rows = records.map((r) => {
    const emp = empMap.get(r.employeeId)
    return [
      r.date,
      emp?.employeeCode || '-',
      emp?.name || 'Unknown',
      emp?.department || '-',
      r.status,
      r.checkIn?.timeDisplay || '-',
      r.checkOut?.timeDisplay || '-',
      formatHours(r.workingMinutes),
      r.lateByMinutes,
      r.checkIn ? r.checkIn.distanceMeters : '-',
    ]
  })

  if (format === 'csv') {
    exportToCSV('AuraWorks_Attendance_Report.csv', headers, rows)
    return
  }

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setFillColor(10, 10, 10)
  doc.rect(0, 0, 297, 26, 'F')
  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(`${settings.companyName} — ATTENDANCE REPORT`, 14, 13)
  doc.setTextColor(190, 190, 190)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Office: ${settings.officeName} | Radius: ${settings.allowedRadiusMeters}m | Records: ${records.length}`, 14, 20)

  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows.map((r) => r.map((v) => String(v))),
    styles: { fontSize: 8, cellPadding: 2.8 },
    headStyles: { fillColor: [20, 20, 20], textColor: [15, 37, 87] },
    alternateRowStyles: { fillColor: [248, 248, 248] },
  })
  doc.save('AuraWorks_Attendance_Report.pdf')
}

export function downloadLeaveReport(
  format: 'csv' | 'pdf',
  leaves: LeaveRequest[],
  employees: Employee[],
  settings: OfficeSettings
) {
  const empMap = new Map(employees.map((e) => [e.id, e]))
  const headers = ['ID', 'Employee', 'Dept', 'Type', 'From', 'To', 'Days', 'Status', 'Reason']
  const rows = leaves.map((l) => {
    const emp = empMap.get(l.employeeId)
    return [l.id, emp?.name || '-', emp?.department || '-', l.type, l.startDate, l.endDate, l.days, l.status, l.reason]
  })
  if (format === 'csv') {
    exportToCSV('AuraWorks_Leave_Report.csv', headers, rows)
    return
  }
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setFillColor(10, 10, 10)
  doc.rect(0, 0, 297, 26, 'F')
  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(`${settings.companyName} — LEAVE REPORT`, 14, 15)
  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows.map((r) => r.map((v) => String(v))),
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [20, 20, 20], textColor: [15, 37, 87] },
  })
  doc.save('AuraWorks_Leave_Report.pdf')
}

export function downloadExpenseReport(
  format: 'csv' | 'pdf',
  expenses: ExpenseClaim[],
  employees: Employee[],
  settings: OfficeSettings
) {
  const empMap = new Map(employees.map((e) => [e.id, e]))
  const headers = ['Date', 'Employee', 'Dept', 'Category', 'Title', 'Amount (INR)', 'Status']
  const rows = expenses.map((e) => {
    const emp = empMap.get(e.employeeId)
    return [e.date, emp?.name || '-', emp?.department || '-', e.category, e.title, e.amount, e.status]
  })
  if (format === 'csv') {
    exportToCSV('AuraWorks_Expense_Report.csv', headers, rows)
    return
  }
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setFillColor(10, 10, 10)
  doc.rect(0, 0, 297, 26, 'F')
  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(`${settings.companyName} — EXPENSE & REIMBURSEMENT REPORT`, 14, 15)
  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows.map((r) => r.map((v) => String(v))),
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [20, 20, 20], textColor: [15, 37, 87] },
  })
  doc.save('AuraWorks_Expense_Report.pdf')
}

export function downloadPayrollReport(
  format: 'csv' | 'pdf',
  payrolls: PayrollSummary[],
  _incentives: IncentiveEntry[],
  settings: OfficeSettings
) {
  const headers = ['Code', 'Employee', 'Dept', 'Base', 'Incentives', 'Gross', 'Late/HD Ded.', 'Loan EMI', 'Absent Ded.', 'PF/Tax', 'Net Payable']
  const rows = payrolls.map((p) => [
    p.employee.employeeCode,
    p.employee.name,
    p.employee.department,
    p.employee.baseSalary,
    p.incentivesTotal,
    p.grossEarnings,
    p.lateDeduction + p.halfDayDeduction,
    p.loanEmiDeduction,
    p.unpaidLeaveDeduction,
    p.pfTaxDeduction,
    p.netPayable,
  ])
  if (format === 'csv') {
    exportToCSV('AuraWorks_Monthly_Payroll.csv', headers, rows)
    return
  }
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  doc.setFillColor(10, 10, 10)
  doc.rect(0, 0, 297, 26, 'F')
  doc.setTextColor(15, 37, 87)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(`${settings.companyName} — MONTHLY PAYROLL REGISTER`, 14, 13)
  doc.setTextColor(190, 190, 190)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const totalNet = payrolls.reduce((s, p) => s + p.netPayable, 0)
  doc.text(`Total Staff: ${payrolls.length} | Total Net Outflow: ${pdfCurrency(totalNet)}`, 14, 20)
  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows.map((r) => r.map((v) => String(v))),
    styles: { fontSize: 8.2, cellPadding: 2.8 },
    headStyles: { fillColor: [20, 20, 20], textColor: [15, 37, 87] },
  })
  doc.save('AuraWorks_Monthly_Payroll.pdf')
}
