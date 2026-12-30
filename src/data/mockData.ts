import type {
  AppState,
  AttendanceRecord,
  Employee,
  ExpenseClaim,
  IncentiveEntry,
  LeaveRequest,
  LoanRecord,
  OfficeSettings,
} from '../types'
import {
  addMonthsToKey,
  generateAvatarSvg,
  generateEmiSchedule,
  generateReceiptSvg,
  generateSelfieSvg,
  getCurrentMonthKey,
  getOffsetDateISO,
  getTodayISO,
  offsetGpsByMeters,
} from '../utils/calculations'

export const DEFAULT_OFFICE_SETTINGS: OfficeSettings = {
  companyName: 'AURAWORKS',
  officeName: 'AuraWorks HQ — HITEC City',
  officeAddress: 'Tower B, Level 14, Mindspace Cyber Pearl, Hyderabad 500081',
  lat: 17.4435,
  lng: 78.3772,
  allowedRadiusMeters: 75,
  shiftStart: '09:30',
  shiftEnd: '18:30',
  gracePeriodMinutes: 15,
  halfDayCutoffMinutes: 120,
  lateMarksPerHalfDayDeduction: 3,
  workingDaysPerMonth: 26,
}

export const OFFICE_PRESETS = [
  {
    name: 'Hyderabad HQ (HITEC)',
    lat: 17.4435,
    lng: 78.3772,
    address: 'Tower B, Level 14, Mindspace Cyber Pearl, Hyderabad',
  },
  {
    name: 'Bengaluru Studio (Indiranagar)',
    lat: 12.9784,
    lng: 77.6408,
    address: '100 Feet Road, Indiranagar, Bengaluru',
  },
  {
    name: 'Mumbai Hub (BKC)',
    lat: 19.0653,
    lng: 72.8681,
    address: 'One BKC, Bandra Kurla Complex, Mumbai',
  },
]

export const IT_INCENTIVE_CATEGORIES = [
  'Project Completion Bonus',
  'Milestone Reward',
  'Client Demo Incentive',
  'On-Call Release Bonus',
]

export const NON_IT_INCENTIVE_CATEGORIES = [
  'Daily Call-Target Incentive',
  'Lead Conversion Bonus',
  'Edit-Delivery Reward',
  'Campaign Bonus',
]

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    employeeCode: 'AW-IT-101',
    name: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav.sharma@auraworks.in',
    department: 'IT',
    designation: 'Senior Full-Stack & AI Calling Engineer',
    role: 'employee',
    avatarUrl: generateAvatarSvg('AS', '#0F2557', '#1C1912', 'IT • AI'),
    faceRegistered: true,
    joinDate: '2024-03-12',
    baseSalary: 95000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '4821',
    panMasked: 'ABCPS****F',
    leaveBalance: { Casual: 8, Sick: 6, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-2',
    employeeCode: 'AW-IT-102',
    name: 'Priya Nair',
    phone: '9876543211',
    email: 'priya.nair@auraworks.in',
    department: 'IT',
    designation: 'AI Voice Agent Architect',
    role: 'employee',
    avatarUrl: generateAvatarSvg('PN', '#16A34A', '#121B17', 'IT • AI'),
    faceRegistered: true,
    joinDate: '2024-06-01',
    baseSalary: 105000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '7190',
    panMasked: 'BDPPN****K',
    leaveBalance: { Casual: 9, Sick: 5, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-3',
    employeeCode: 'AW-IT-103',
    name: 'Rohan Kulkarni',
    phone: '9876543212',
    email: 'rohan.k@auraworks.in',
    department: 'IT',
    designation: 'React & Automation Developer',
    role: 'employee',
    avatarUrl: generateAvatarSvg('RK', '#0F2557', '#18181A', 'IT • DEV'),
    faceRegistered: true,
    joinDate: '2025-01-15',
    baseSalary: 72000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '3304',
    panMasked: 'CHPRK****M',
    leaveBalance: { Casual: 6, Sick: 7, Emergency: 2 },
    active: true,
  },
  {
    id: 'emp-4',
    employeeCode: 'AW-IT-104',
    name: 'Sneha Reddy',
    phone: '9876543213',
    email: 'sneha.reddy@auraworks.in',
    department: 'IT',
    designation: 'LLM Ops & QA Engineer',
    role: 'employee',
    avatarUrl: generateAvatarSvg('SR', '#D97706', '#1C1810', 'IT • OPS'),
    faceRegistered: true,
    joinDate: '2024-09-20',
    baseSalary: 68000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '9052',
    panMasked: 'DMPSR****P',
    leaveBalance: { Casual: 7, Sick: 6, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-5',
    employeeCode: 'AW-NI-201',
    name: 'Karthik Verma',
    phone: '9876543214',
    email: 'karthik.v@auraworks.in',
    department: 'Non-IT',
    designation: 'Lead Telecaller — Enterprise Sales',
    role: 'employee',
    avatarUrl: generateAvatarSvg('KV', '#0F2557', '#1C1712', 'TELECALL'),
    faceRegistered: true,
    joinDate: '2024-02-05',
    baseSalary: 38000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '6142',
    panMasked: 'ERPKV****Q',
    leaveBalance: { Casual: 5, Sick: 4, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-6',
    employeeCode: 'AW-NI-202',
    name: 'Ananya Deshmukh',
    phone: '9876543215',
    email: 'ananya.d@auraworks.in',
    department: 'Non-IT',
    designation: 'Senior Video Editor & Motion Designer',
    role: 'employee',
    avatarUrl: generateAvatarSvg('AD', '#16A34A', '#141B19', 'EDITOR'),
    faceRegistered: true,
    joinDate: '2024-05-18',
    baseSalary: 46000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '2278',
    panMasked: 'FGPAD****T',
    leaveBalance: { Casual: 10, Sick: 6, Emergency: 2 },
    active: true,
  },
  {
    id: 'emp-7',
    employeeCode: 'AW-NI-203',
    name: 'Vikram Joshi',
    phone: '9876543216',
    email: 'vikram.j@auraworks.in',
    department: 'Non-IT',
    designation: 'Telecaller — Outbound Growth',
    role: 'employee',
    avatarUrl: generateAvatarSvg('VJ', '#D97706', '#1B1610', 'TELECALL'),
    faceRegistered: true,
    joinDate: '2025-02-01',
    baseSalary: 32000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '8490',
    panMasked: 'GHPVJ****B',
    leaveBalance: { Casual: 4, Sick: 5, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-8',
    employeeCode: 'AW-NI-204',
    name: 'Meera Iyer',
    phone: '9876543217',
    email: 'meera.iyer@auraworks.in',
    department: 'Non-IT',
    designation: 'Content Editor & Reels Specialist',
    role: 'employee',
    avatarUrl: generateAvatarSvg('MI', '#0F2557', '#1B161A', 'EDITOR'),
    faceRegistered: true,
    joinDate: '2024-11-11',
    baseSalary: 42000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '1539',
    panMasked: 'HIPMI****L',
    leaveBalance: { Casual: 6, Sick: 5, Emergency: 3 },
    active: true,
  },
  {
    id: 'emp-9',
    employeeCode: 'AW-NI-205',
    name: 'Arjun Malhotra',
    phone: '9876543218',
    email: 'arjun.m@auraworks.in',
    department: 'Non-IT',
    designation: 'Client Calling Executive',
    role: 'employee',
    avatarUrl: generateAvatarSvg('AM', '#DC2626', '#1D1414', 'TELECALL'),
    faceRegistered: true,
    joinDate: '2025-03-01',
    baseSalary: 30000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '5011',
    panMasked: 'JKPAM****R',
    leaveBalance: { Casual: 5, Sick: 3, Emergency: 2 },
    active: true,
  },
  {
    id: 'emp-10',
    employeeCode: 'AW-AD-001',
    name: 'Sirisha Rao',
    phone: '9000000001',
    email: 'sirisha.rao@auraworks.in',
    department: 'IT',
    designation: 'Founder & Managing Director',
    role: 'admin',
    avatarUrl: generateAvatarSvg('SR', '#1E3A8A', '#1C1910', 'OWNER'),
    faceRegistered: true,
    joinDate: '2022-01-10',
    baseSalary: 180000,
    shiftStart: '09:30',
    shiftEnd: '18:30',
    bankLast4: '0009',
    panMasked: 'AAWAS****A',
    leaveBalance: { Casual: 12, Sick: 10, Emergency: 5 },
    active: true,
  },
]

function makeSelfie(
  emp: Employee,
  timeStr: string,
  dist: number,
  bearing: number,
  accent: string,
  type: 'CHECK-IN' | 'CHECK-OUT'
) {
  const pos = offsetGpsByMeters(
    DEFAULT_OFFICE_SETTINGS.lat,
    DEFAULT_OFFICE_SETTINGS.lng,
    dist,
    bearing
  )
  return {
    pos,
    url: generateSelfieSvg(
      emp.name,
      emp.name
        .split(' ')
        .map((p) => p[0])
        .join(''),
      timeStr,
      `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`,
      accent,
      type
    ),
  }
}

export function buildInitialAttendance(): AttendanceRecord[] {
  const today = getTodayISO()
  const records: AttendanceRecord[] = []

  const todaySpecs: Array<{
    empIndex: number
    status: AttendanceRecord['status']
    inTime?: string
    outTime?: string
    dist: number
    bearing: number
    hours: number
    lateMin: number
    notes?: string
  }> = [
    { empIndex: 0, status: 'Present', inTime: '09:24 AM', dist: 22, bearing: 45, hours: 375, lateMin: 0 },
    { empIndex: 1, status: 'Present', inTime: '09:18 AM', dist: 14, bearing: 160, hours: 382, lateMin: 0 },
    { empIndex: 2, status: 'Late', inTime: '10:04 AM', dist: 38, bearing: 280, hours: 336, lateMin: 34, notes: 'Metro delay — auto late mark' },
    { empIndex: 3, status: 'Present', inTime: '09:39 AM', dist: 31, bearing: 110, hours: 361, lateMin: 9, notes: 'Within 15m grace window' },
    { empIndex: 4, status: 'Present', inTime: '09:29 AM', outTime: '06:34 PM', dist: 19, bearing: 215, hours: 545, lateMin: 0 },
    { empIndex: 5, status: 'Half-Day', inTime: '12:08 PM', dist: 44, bearing: 325, hours: 212, lateMin: 158, notes: 'Late cutoff crossed — Half-Day' },
    { empIndex: 6, status: 'Late', inTime: '09:57 AM', dist: 52, bearing: 65, hours: 343, lateMin: 27, notes: 'Auto late mark (>15m grace)' },
    { empIndex: 7, status: 'On Leave', dist: 0, bearing: 0, hours: 0, lateMin: 0, notes: 'Approved Casual Leave' },
    { empIndex: 8, status: 'Absent', dist: 0, bearing: 0, hours: 0, lateMin: 0, notes: 'No check-in recorded' },
    { empIndex: 9, status: 'Present', inTime: '09:10 AM', dist: 12, bearing: 0, hours: 390, lateMin: 0 },
  ]

  todaySpecs.forEach((spec) => {
    const emp = INITIAL_EMPLOYEES[spec.empIndex]
    const accent =
      spec.status === 'Present'
        ? '#16A34A'
        : spec.status === 'Late' || spec.status === 'Half-Day'
        ? '#D97706'
        : '#DC2626'

    const rec: AttendanceRecord = {
      id: `att-${today}-${emp.id}`,
      employeeId: emp.id,
      date: today,
      status: spec.status,
      workingMinutes: spec.hours,
      lateByMinutes: spec.lateMin,
      notes: spec.notes,
    }

    if (spec.inTime) {
      const s = makeSelfie(emp, spec.inTime, spec.dist, spec.bearing, accent, 'CHECK-IN')
      rec.checkIn = {
        timestamp: `${today}T09:24:00`,
        timeDisplay: spec.inTime,
        lat: s.pos.lat,
        lng: s.pos.lng,
        distanceMeters: spec.dist,
        selfieUrl: s.url,
        verifiedInZone: spec.dist <= DEFAULT_OFFICE_SETTINGS.allowedRadiusMeters,
      }
    }

    if (spec.outTime) {
      const s = makeSelfie(emp, spec.outTime, spec.dist + 5, spec.bearing + 15, '#0F2557', 'CHECK-OUT')
      rec.checkOut = {
        timestamp: `${today}T18:34:00`,
        timeDisplay: spec.outTime,
        lat: s.pos.lat,
        lng: s.pos.lng,
        distanceMeters: spec.dist + 5,
        selfieUrl: s.url,
        verifiedInZone: spec.dist + 5 <= DEFAULT_OFFICE_SETTINGS.allowedRadiusMeters,
      }
    }

    records.push(rec)
  })

  for (let offset = -1; offset >= -6; offset--) {
    const date = getOffsetDateISO(offset)
    INITIAL_EMPLOYEES.forEach((emp, i) => {
      const seed = Math.abs((offset * 7 + i * 3) % 10)
      let status: AttendanceRecord['status'] = 'Present'
      let lateMin = 0
      let workMin = 540 - (seed % 3) * 12
      let inTime = `09:${String(15 + (seed % 20)).padStart(2, '0')} AM`
      const outTime = `06:${String(25 + (seed % 20)).padStart(2, '0')} PM`

      if (i !== 9 && seed === 1) {
        status = 'Late'
        lateMin = 26 + (i % 15)
        inTime = `09:${String(48 + (i % 10)).padStart(2, '0')} AM`
        workMin = 510
      } else if (i === 4 && offset === -2) {
        status = 'Late'
        lateMin = 32
        inTime = '10:02 AM'
        workMin = 495
      } else if (i === 2 && offset === -3) {
        status = 'Late'
        lateMin = 24
        inTime = '09:54 AM'
        workMin = 505
      } else if (i === 6 && offset === -4) {
        status = 'Half-Day'
        lateMin = 135
        inTime = '11:45 AM'
        workMin = 270
      } else if (i === 8 && offset === -2) {
        status = 'Absent'
        workMin = 0
      } else if (i === 7 && offset === -1) {
        status = 'On Leave'
        workMin = 0
      }

      const dist = 16 + ((i * 9 + Math.abs(offset) * 5) % 45)
      const accent = status === 'Present' ? '#16A34A' : '#D97706'
      const rec: AttendanceRecord = {
        id: `att-${date}-${emp.id}`,
        employeeId: emp.id,
        date,
        status,
        workingMinutes: workMin,
        lateByMinutes: lateMin,
      }

      if (status !== 'Absent' && status !== 'On Leave') {
        const sIn = makeSelfie(emp, inTime, dist, (i * 42) % 360, accent, 'CHECK-IN')
        const sOut = makeSelfie(emp, outTime, dist + 4, (i * 42 + 12) % 360, '#0F2557', 'CHECK-OUT')
        rec.checkIn = {
          timestamp: `${date}T09:20:00`,
          timeDisplay: inTime,
          lat: sIn.pos.lat,
          lng: sIn.pos.lng,
          distanceMeters: dist,
          selfieUrl: sIn.url,
          verifiedInZone: true,
        }
        rec.checkOut = {
          timestamp: `${date}T18:30:00`,
          timeDisplay: outTime,
          lat: sOut.pos.lat,
          lng: sOut.pos.lng,
          distanceMeters: dist + 4,
          selfieUrl: sOut.url,
          verifiedInZone: true,
        }
      }
      records.push(rec)
    })
  }

  return records
}

export const INITIAL_LEAVES: LeaveRequest[] = [
  {
    id: 'lv-101',
    employeeId: 'emp-1',
    type: 'Casual',
    startDate: getOffsetDateISO(3),
    endDate: getOffsetDateISO(4),
    days: 2,
    reason: 'Attending cousin wedding in Vizag; sprint handoff completed with Priya.',
    status: 'Pending',
    appliedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  },
  {
    id: 'lv-102',
    employeeId: 'emp-5',
    type: 'Emergency',
    startDate: getOffsetDateISO(1),
    endDate: getOffsetDateISO(1),
    days: 1,
    reason: 'Urgent family hospital visit in morning hours.',
    status: 'Pending',
    appliedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'lv-103',
    employeeId: 'emp-8',
    type: 'Casual',
    startDate: getOffsetDateISO(-1),
    endDate: getTodayISO(),
    days: 2,
    reason: 'Personal travel; all campaign reels queued in advance.',
    status: 'Approved',
    appliedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    reviewedBy: 'Sirisha Rao',
    reviewedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    adminNote: 'Approved. Rejoin Wednesday sharp.',
  },
  {
    id: 'lv-104',
    employeeId: 'emp-6',
    type: 'Sick',
    startDate: getOffsetDateISO(-8),
    endDate: getOffsetDateISO(-7),
    days: 2,
    reason: 'Seasonal fever and doctor advised rest.',
    status: 'Approved',
    appliedAt: new Date(Date.now() - 220 * 3600 * 1000).toISOString(),
    reviewedBy: 'Sirisha Rao',
    reviewedAt: new Date(Date.now() - 210 * 3600 * 1000).toISOString(),
  },
  {
    id: 'lv-105',
    employeeId: 'emp-7',
    type: 'Casual',
    startDate: getOffsetDateISO(-5),
    endDate: getOffsetDateISO(-4),
    days: 2,
    reason: 'Short weekend getaway request.',
    status: 'Rejected',
    appliedAt: new Date(Date.now() - 150 * 3600 * 1000).toISOString(),
    reviewedBy: 'Sirisha Rao',
    reviewedAt: new Date(Date.now() - 140 * 3600 * 1000).toISOString(),
    adminNote: 'Peak outbound calling campaign window.',
  },
]

export const INITIAL_EXPENSES: ExpenseClaim[] = [
  {
    id: 'exp-101',
    employeeId: 'emp-1',
    category: 'Software & AI Tools',
    amount: 4250,
    date: getOffsetDateISO(-1),
    title: 'Voice AI API Top-up (Testing)',
    description: 'Credits for load-testing the multilingual AI calling agent pipeline.',
    receiptUrl: generateReceiptSvg('Cloud Voice Labs', 'Software & AI Tools', 4250, getOffsetDateISO(-1), 'AW-8841'),
    status: 'Pending',
    submittedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'exp-102',
    employeeId: 'emp-5',
    category: 'Client Meeting',
    amount: 2180,
    date: getOffsetDateISO(-2),
    title: 'Enterprise Prospect Coffee Meet',
    description: 'Client demo pitch in Jubilee Hills with two regional heads.',
    receiptUrl: generateReceiptSvg('Third Wave Roasters', 'Client Meeting', 2180, getOffsetDateISO(-2), 'AW-8819'),
    status: 'Approved',
    submittedAt: new Date(Date.now() - 32 * 3600 * 1000).toISOString(),
    reviewedAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
  },
  {
    id: 'exp-103',
    employeeId: 'emp-6',
    category: 'Office Supplies',
    amount: 1650,
    date: getOffsetDateISO(-4),
    title: 'USB-C SSD Enclosure & Cables',
    description: 'Fast transfer adapter for 4K client raw reel footage.',
    receiptUrl: generateReceiptSvg('Croma Electronics', 'Office Supplies', 1650, getOffsetDateISO(-4), 'AW-8790'),
    status: 'Reimbursed',
    submittedAt: new Date(Date.now() - 96 * 3600 * 1000).toISOString(),
    reviewedAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
  },
  {
    id: 'exp-104',
    employeeId: 'emp-2',
    category: 'Travel',
    amount: 1420,
    date: getOffsetDateISO(-3),
    title: 'Client Site Airport Cab',
    description: 'Round-trip Uber Premier for architecture review session.',
    receiptUrl: generateReceiptSvg('Uber Business India', 'Travel', 1420, getOffsetDateISO(-3), 'AW-8802'),
    status: 'Pending',
    submittedAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
  },
  {
    id: 'exp-105',
    employeeId: 'emp-1',
    category: 'Travel',
    amount: 890,
    date: getOffsetDateISO(-5),
    title: 'Late Deployment Cab',
    description: 'Safe commute after 11:30 PM production AI release.',
    receiptUrl: generateReceiptSvg('Uber Business India', 'Travel', 890, getOffsetDateISO(-5), 'AW-8755'),
    status: 'Reimbursed',
    submittedAt: new Date(Date.now() - 120 * 3600 * 1000).toISOString(),
    reviewedAt: new Date(Date.now() - 98 * 3600 * 1000).toISOString(),
  },
]

export const INITIAL_INCENTIVES: IncentiveEntry[] = [
  // IT Staff Incentives
  {
    id: 'inc-1',
    employeeId: 'emp-1',
    department: 'IT',
    date: getTodayISO(),
    category: 'Project Completion Bonus',
    label: 'AI Calling Latency Cut (-42%)',
    metricValue: 'Sprint Milestone #14',
    amount: 8500,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Approved',
  },
  {
    id: 'inc-2',
    employeeId: 'emp-1',
    department: 'IT',
    date: getOffsetDateISO(-4),
    category: 'Milestone Reward',
    label: 'On-Call Night Release Bonus',
    metricValue: '2 Prod Deploys',
    amount: 3000,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Approved',
  },
  {
    id: 'inc-3',
    employeeId: 'emp-1',
    department: 'IT',
    date: getTodayISO(),
    category: 'Client Demo Incentive',
    label: 'FinTech Voice Bot Live Demo',
    metricValue: 'Sign-off Pending',
    amount: 4000,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Pending',
  },
  {
    id: 'inc-4',
    employeeId: 'emp-2',
    department: 'IT',
    date: getOffsetDateISO(-2),
    category: 'Project Completion Bonus',
    label: 'Telugu & Hindi Voice Bot Launch',
    metricValue: '98.4% Intent Accuracy',
    amount: 12000,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Approved',
  },
  {
    id: 'inc-5',
    employeeId: 'emp-3',
    department: 'IT',
    date: getOffsetDateISO(-3),
    category: 'Milestone Reward',
    label: 'CRM Webhook Automation Shipped',
    metricValue: 'Zero Regression',
    amount: 4500,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Approved',
  },
  // Non-IT Staff Incentives
  {
    id: 'inc-6',
    employeeId: 'emp-5',
    department: 'Non-IT',
    date: getTodayISO(),
    category: 'Lead Conversion Bonus',
    label: 'Enterprise Demo Bookings',
    metricValue: '14 Qualified Leads',
    amount: 4200,
    type: 'Commission',
    frequency: 'Recurring',
    status: 'Approved',
  },
  {
    id: 'inc-7',
    employeeId: 'emp-5',
    department: 'Non-IT',
    date: getOffsetDateISO(-2),
    category: 'Daily Call-Target Incentive',
    label: 'Daily Calling Target Streak',
    metricValue: '120+ Calls / Day (x5)',
    amount: 2500,
    type: 'Daily Target',
    frequency: 'Recurring',
    status: 'Approved',
  },
  {
    id: 'inc-8',
    employeeId: 'emp-6',
    department: 'Non-IT',
    date: getOffsetDateISO(-1),
    category: 'Edit-Delivery Reward',
    label: 'High-Retention Reel Batch',
    metricValue: '9 Edits Delivered',
    amount: 3600,
    type: 'Daily Target',
    frequency: 'One-Time',
    status: 'Approved',
  },
  {
    id: 'inc-9',
    employeeId: 'emp-7',
    department: 'Non-IT',
    date: getTodayISO(),
    category: 'Lead Conversion Bonus',
    label: 'Outbound Closure Bonus',
    metricValue: '6 Closures',
    amount: 3000,
    type: 'Commission',
    frequency: 'One-Time',
    status: 'Pending',
  },
  {
    id: 'inc-10',
    employeeId: 'emp-8',
    department: 'Non-IT',
    date: getOffsetDateISO(-3),
    category: 'Edit-Delivery Reward',
    label: 'Viral Campaign Edit Bonus',
    metricValue: '250K+ Organic Views',
    amount: 2800,
    type: 'Bonus',
    frequency: 'One-Time',
    status: 'Approved',
  },
]

export function buildInitialLoans(): LoanRecord[] {
  const curMonth = getCurrentMonthKey()
  const twoMonthsAgo = addMonthsToKey(curMonth, -2)
  const oneMonthAgo = addMonthsToKey(curMonth, -1)
  const fourMonthsAgo = addMonthsToKey(curMonth, -4)
  const nextMonth = addMonthsToKey(curMonth, 1)

  const aaravSched = generateEmiSchedule(60000, 6, twoMonthsAgo, 2)
  const karthikSched = generateEmiSchedule(24000, 4, oneMonthAgo, 1)
  const ananyaSched = generateEmiSchedule(18000, 3, fourMonthsAgo, 3)

  return [
    {
      id: 'ln-101',
      employeeId: 'emp-1',
      type: 'Loan',
      requestedAmount: 60000,
      approvedAmount: 60000,
      tenureMonths: 6,
      startMonth: twoMonthsAgo,
      reason: 'Home appliance upgrade & family relocation deposit.',
      status: 'Approved',
      requestedAt: new Date(Date.now() - 62 * 86400 * 1000).toISOString(),
      reviewedBy: 'Sirisha Rao',
      reviewedAt: new Date(Date.now() - 60 * 86400 * 1000).toISOString(),
      adminNote: 'Approved at 0% interest; auto-deducted from monthly payroll.',
      ...aaravSched,
    },
    {
      id: 'ln-102',
      employeeId: 'emp-5',
      type: 'Salary Advance',
      requestedAmount: 24000,
      approvedAmount: 24000,
      tenureMonths: 4,
      startMonth: oneMonthAgo,
      reason: 'Medical checkup expenses for parents.',
      status: 'Approved',
      requestedAt: new Date(Date.now() - 32 * 86400 * 1000).toISOString(),
      reviewedBy: 'Sirisha Rao',
      reviewedAt: new Date(Date.now() - 30 * 86400 * 1000).toISOString(),
      ...karthikSched,
    },
    {
      id: 'ln-103',
      employeeId: 'emp-3',
      type: 'Loan',
      requestedAmount: 45000,
      approvedAmount: 0,
      tenureMonths: 5,
      startMonth: nextMonth,
      reason: 'MacBook M-series laptop battery & display service.',
      status: 'Pending',
      requestedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
      emiAmount: 9000,
      paidAmount: 0,
      remainingBalance: 0,
      schedule: [],
    },
    {
      id: 'ln-104',
      employeeId: 'emp-7',
      type: 'Salary Advance',
      requestedAmount: 15000,
      approvedAmount: 0,
      tenureMonths: 3,
      startMonth: nextMonth,
      reason: 'Rent deposit advance for new accommodation.',
      status: 'Pending',
      requestedAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
      emiAmount: 5000,
      paidAmount: 0,
      remainingBalance: 0,
      schedule: [],
    },
    {
      id: 'ln-105',
      employeeId: 'emp-6',
      type: 'Salary Advance',
      requestedAmount: 18000,
      approvedAmount: 18000,
      tenureMonths: 3,
      startMonth: fourMonthsAgo,
      reason: 'Personal camera gimbal equipment.',
      status: 'Completed',
      requestedAt: new Date(Date.now() - 125 * 86400 * 1000).toISOString(),
      reviewedBy: 'Sirisha Rao',
      reviewedAt: new Date(Date.now() - 120 * 86400 * 1000).toISOString(),
      ...ananyaSched,
    },
  ]
}

export function createInitialState(): AppState {
  return {
    isAuthenticated: false,
    activeRole: 'employee',
    currentEmployeeId: 'emp-1',
    employees: INITIAL_EMPLOYEES,
    attendance: buildInitialAttendance(),
    leaves: INITIAL_LEAVES,
    expenses: INITIAL_EXPENSES,
    incentives: INITIAL_INCENTIVES,
    loans: buildInitialLoans(),
    settings: DEFAULT_OFFICE_SETTINGS,
    simulatedDistanceMeters: 28,
    useRealGps: false,
  }
}
