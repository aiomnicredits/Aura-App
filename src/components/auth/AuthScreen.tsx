import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { Department } from '../../types'
import { SelfieModal } from '../attendance/SelfieModal'
import { CompanyLogo } from '../ui/Primitives'

type AuthMode = 'login' | 'onboard'
type LoginStep = 'phone' | 'otp'

export const AuthScreen: React.FC = () => {
  const { state, loginByPhone, registerNewEmployee, notify } = useApp()
  const [mode, setMode] = useState<AuthMode>('login')
  const [step, setStep] = useState<LoginStep>('phone')
  const [phone, setPhone] = useState('9876543210')
  const [otp, setOtp] = useState(['4', '8', '2', '9'])
  const [resendTimer, setResendTimer] = useState(0)
  const otpRefs = useRef<Array<HTMLInputElement | null>>([])

  // Onboarding state
  const [fullName, setFullName] = useState('')
  const [obPhone, setObPhone] = useState('')
  const [obEmail, setObEmail] = useState('')
  const [department, setDepartment] = useState<Department>('IT')
  const [designation, setDesignation] = useState('Full-Stack / AI Calling Engineer')
  const [salary, setSalary] = useState('55000')
  const [facePhoto, setFacePhoto] = useState<string | null>(null)
  const [faceModalOpen, setFaceModalOpen] = useState(false)

  useEffect(() => {
    if (resendTimer <= 0) return
    const id = window.setInterval(() => setResendTimer((t) => Math.max(0, t - 1)), 1000)
    return () => window.clearInterval(id)
  }, [resendTimer])

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault()
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      notify('error', 'Invalid Mobile Number', 'Enter a valid 10-digit registered number.')
      return
    }
    setStep('otp')
    setResendTimer(30)
    notify('info', 'OTP Sent (Demo Mode)', 'Use demo code 4829 or tap Verify & Enter.')
  }

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1)
    const next = [...otp]
    next[index] = clean
    setOtp(next)
    if (clean && index < 3) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault()
    const code = otp.join('')
    if (code.length < 4) {
      notify('error', 'Enter 4-Digit OTP', 'Demo OTP is 4829.')
      return
    }
    const matched = loginByPhone(phone)
    if (!matched) {
      notify('warning', 'Number Not Registered', 'Switching to First-Time Onboarding to capture Face-ID.')
      setObPhone(phone)
      setMode('onboard')
      setStep('phone')
    }
  }

  const handleQuickDemoLogin = (targetPhone: string, asRole: 'employee' | 'admin') => {
    setPhone(targetPhone)
    loginByPhone(targetPhone, asRole)
  }

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim() || obPhone.replace(/\D/g, '').length < 10) {
      notify('error', 'Complete Required Fields', 'Name and 10-digit phone are required.')
      return
    }
    if (!facePhoto) {
      notify('warning', 'Face-Scan Required', 'Capture your face-ID photo to register.')
      setFaceModalOpen(true)
      return
    }
    registerNewEmployee({
      name: fullName,
      phone: obPhone,
      email: obEmail,
      department,
      designation,
      baseSalary: Number(salary) || 40000,
      facePhotoUrl: facePhoto,
    })
  }

  return (
    <div className="grid-backdrop relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F4F7FB] px-4 py-10">
      {/* Subtle navy & emerald ambient glow */}
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[420px] w-[540px] -translate-x-1/2 rounded-full bg-[#1E3A8A]/8 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-[360px] w-[480px] rounded-full bg-[#16A34A]/6 blur-[120px]" />

      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero Branding Panel */}
          <div className="space-y-6 lg:col-span-6">
            <CompanyLogo />
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-sm border border-[#0F2557]/35 bg-[#EFF6FF] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#1E3A8A]">
                <Sparkles className="h-3 w-3" /> Workforce OS • v2.6
              </div>
              <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#0F172A] sm:text-5xl">
                Precision <span className="gold-shimmer-text">Attendance</span>,<br />
                HRM &amp; Payroll.
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-[#475569]">
                Built for <strong className="text-[#0F172A]">AuraWorks</strong> — unifying{' '}
                <span className="text-[#1E3A8A]">IT Staff</span> (developers &amp; AI calling) and{' '}
                <span className="text-[#15803D]">Non-IT Staff</span> (telecallers &amp; editors) under
                geo-fenced selfie attendance, instant approvals, and automated PDF payroll.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Geo-Fence', value: `${state.settings.allowedRadiusMeters}m`, sub: 'Live Radar' },
                { label: 'Shift Rule', value: state.settings.shiftStart, sub: `${state.settings.gracePeriodMinutes}m Grace` },
                { label: 'Active Staff', value: String(state.employees.length), sub: 'IT + Non-IT' },
              ].map((s) => (
                <div key={s.label} className="cred-card rounded-sm p-3">
                  <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
                    {s.label}
                  </div>
                  <div className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                    {s.value}
                  </div>
                  <div className="font-mono text-[10px] text-[#0F2557]">{s.sub}</div>
                </div>
              ))}
            </div>

            {/* Instant Demo Access */}
            <div className="space-y-2 pt-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#64748B]">
                Instant Demo Login (One Tap)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('9876543210', 'employee')}
                  className="cred-btn-dark flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-semibold"
                >
                  <span className="h-2 w-2 rounded-full bg-[#0F2557]" />
                  Aarav (IT Dev)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('9876543214', 'employee')}
                  className="cred-btn-dark flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-semibold"
                >
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                  Karthik (Telecaller)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('9000000001', 'admin')}
                  className="cred-btn-dark flex items-center gap-2 rounded-sm border-[#0F2557]/50 px-3 py-2 text-xs font-semibold text-[#1E3A8A]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Sirisha (Admin / Owner)
                </button>
              </div>
            </div>
          </div>

          {/* Right Interactive Auth Card */}
          <div className="lg:col-span-6">
            <div className="cred-card-gold rounded-sm p-6 sm:p-7">
              {/* Mode switcher */}
              <div className="mb-6 grid grid-cols-2 gap-1 rounded-sm border border-[#CBD5E1] bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setStep('phone')
                  }}
                  className={`flex items-center justify-center gap-2 rounded-sm py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                    mode === 'login'
                      ? 'bg-[#0F2557] text-white shadow-[0_2px_0_#091736]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Staff OTP Login
                </button>
                <button
                  type="button"
                  onClick={() => setMode('onboard')}
                  className={`flex items-center justify-center gap-2 rounded-sm py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                    mode === 'onboard'
                      ? 'bg-[#0F2557] text-white shadow-[0_2px_0_#091736]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" /> First-Time Onboard
                </button>
              </div>

              {mode === 'login' ? (
                step === 'phone' ? (
                  <form onSubmit={handleSendOtp} className="space-y-4 animate-fade-up">
                    <div>
                      <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#0F172A]">
                        Sign In with Mobile
                      </h2>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Enter your registered AuraWorks phone number for OTP verification.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-widest text-[#475569]">
                        Phone Number
                      </label>
                      <div className="flex">
                        <span className="flex items-center rounded-l-sm border border-r-0 border-[#CBD5E1] bg-[#FFFFFF] px-3 font-mono text-sm font-bold text-[#0F2557]">
                          +91
                        </span>
                        <input
                          type="tel"
                          maxLength={10}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="9876543210"
                          className="cred-input w-full rounded-r-sm px-3.5 py-3 font-mono text-base tracking-[0.14em]"
                          required
                        />
                      </div>
                      <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                        Registered: 9876543210 (IT) • 9876543214 (Non-IT) • 9000000001 (Admin)
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3.5 font-display text-xs font-bold uppercase tracking-[0.14em]"
                    >
                      Send Verification OTP <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-5 animate-fade-up">
                    <div>
                      <div className="flex items-center gap-2 text-[#0F2557]">
                        <KeyRound className="h-4 w-4" />
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
                          OTP Dispatched to +91 {phone}
                        </span>
                      </div>
                      <h2 className="mt-1 font-display text-xl font-bold uppercase text-[#0F172A]">
                        Verify 4-Digit Code
                      </h2>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Demo OTP pre-filled: <span className="font-mono text-[#1E3A8A]">4829</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-3">
                      {otp.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpRefs.current[idx] = el
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          className="cred-input h-14 rounded-sm text-center font-mono text-2xl font-bold text-[#1E3A8A]"
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => setStep('phone')}
                        className="text-[#64748B] underline hover:text-[#0F172A]"
                      >
                        Change number
                      </button>
                      <button
                        type="button"
                        disabled={resendTimer > 0}
                        onClick={() => {
                          setResendTimer(30)
                          notify('info', 'OTP Resent', 'Demo code remains 4829.')
                        }}
                        className="text-[#0F2557] disabled:text-[#94A3B8]"
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3.5 font-display text-xs font-bold uppercase tracking-[0.14em]"
                    >
                      Verify &amp; Enter Portal <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleOnboardSubmit} className="space-y-4 animate-fade-up">
                  <div>
                    <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#0F172A]">
                      Register Employee Face-ID
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Complete your profile and capture a live face scan to enable geo-fenced punching.
                    </p>
                  </div>

                  {/* Face-scan registration tile */}
                  <div className="flex items-center gap-4 rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] p-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sm border border-[#0F2557]/60 bg-[#FFFFFF]">
                      {facePhoto ? (
                        <img src={facePhoto} alt="Registered face scan" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ScanFace className="h-7 w-7 text-[#0F2557]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        {facePhoto ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Face Scan Captured
                          </>
                        ) : (
                          'Live Face-Scan Required'
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        Front camera selfie or Studio Scan fallback.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFaceModalOpen(true)}
                      className="cred-btn-dark shrink-0 rounded-sm border-[#0F2557]/50 px-3 py-2 font-mono text-[10px] font-bold uppercase text-[#1E3A8A]"
                    >
                      {facePhoto ? 'Rescan' : 'Scan Face'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Divya Menon"
                        className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={obPhone}
                        onChange={(e) => setObPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="9876500123"
                        className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Department
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['IT', 'Non-IT'] as Department[]).map((dept) => (
                          <button
                            key={dept}
                            type="button"
                            onClick={() => {
                              setDepartment(dept)
                              setDesignation(dept === 'IT' ? 'AI Calling Engineer' : 'Telecaller / Editor')
                            }}
                            className={`rounded-sm border py-2 font-mono text-[11px] font-bold uppercase transition ${
                              department === dept
                                ? 'border-[#0F2557] bg-[#DBEAFE] text-[#1E3A8A]'
                                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]'
                            }`}
                          >
                            {dept}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Role / Designation
                      </label>
                      <input
                        type="text"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Work Email
                      </label>
                      <input
                        type="email"
                        value={obEmail}
                        onChange={(e) => setObEmail(e.target.value)}
                        placeholder="name@auraworks.in"
                        className="cred-input w-full rounded-sm px-3 py-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-[#64748B]">
                        Monthly Base (INR)
                      </label>
                      <input
                        type="number"
                        min={10000}
                        step={1000}
                        value={salary}
                        onChange={(e) => setSalary(e.target.value)}
                        className="cred-input w-full rounded-sm px-3 py-2.5 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3.5 font-display text-xs font-bold uppercase tracking-[0.14em]"
                  >
                    Complete Onboarding &amp; Start <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <SelfieModal
        open={faceModalOpen}
        onClose={() => setFaceModalOpen(false)}
        onCapture={(url) => setFacePhoto(url)}
        employeeName={fullName || 'New Employee'}
        mode="FACE-REGISTER"
      />
    </div>
  )
}
