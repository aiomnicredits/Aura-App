import React from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import type { ToastMessage } from '../../types'

export const AuraWorksMark: React.FC<{ size?: number; inverted?: boolean }> = ({
  size = 40,
  inverted = false,
}) => {
  const uid = React.useId().replace(/:/g, '')
  const gradId = `awTile_${uid}`
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          {inverted ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E0ECFF" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0F2557" />
            </>
          )}
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="13"
        fill={`url(#${gradId})`}
        stroke={inverted ? '#93C5FD' : '#091736'}
        strokeWidth="2"
      />
      <circle
        cx="32"
        cy="32"
        r="22"
        fill="none"
        stroke={inverted ? '#0F2557' : '#FFFFFF'}
        strokeOpacity="0.14"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <path
        d="M32 14L16.5 48.5h7.2l3.1-7.4h10.4l3.1 7.4h7.2L32 14zm-2.6 21.3L32 28.9l2.6 6.4h-5.2z"
        fill={inverted ? '#0F2557' : '#FFFFFF'}
      />
      <path
        d="M21.5 44.2l5.2-4.6 5.3 4.6 5.3-4.6 5.2 4.6"
        fill="none"
        stroke={inverted ? '#1D4ED8' : '#93C5FD'}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.88"
      />
      <circle
        cx="49"
        cy="15"
        r="5.2"
        fill="#16A34A"
        stroke={inverted ? '#0F2557' : '#FFFFFF'}
        strokeWidth="2"
      />
    </svg>
  )
}

export const CompanyLogo: React.FC<{ compact?: boolean; lightText?: boolean }> = ({
  compact = false,
  lightText = false,
}) => (
  <div className="flex items-center gap-3 select-none">
    <div className="drop-shadow-[0_3px_8px_rgba(15,37,87,0.22)]">
      <AuraWorksMark size={compact ? 36 : 40} inverted={lightText} />
    </div>
    {!compact && (
      <div className="leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-display text-base font-bold tracking-[0.14em] ${
              lightText ? 'text-white' : 'text-[#0F2557]'
            }`}
          >
            AURA<span className={lightText ? 'text-[#93C5FD]' : 'text-[#1D4ED8]'}>WORKS</span>
          </span>
          <span
            className={`rounded-[2px] px-1 py-[1px] font-mono text-[8px] font-bold uppercase tracking-wider ${
              lightText
                ? 'bg-white/15 text-blue-100'
                : 'border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
            }`}
          >
            PRO
          </span>
        </div>
        <div
          className={`mt-1 font-mono text-[9px] font-medium tracking-[0.18em] uppercase ${
            lightText ? 'text-blue-200' : 'text-[#64748B]'
          }`}
        >
          HRM • Finance • Payroll
        </div>
      </div>
    )}
  </div>
)

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AW'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const InitialsBadge: React.FC<{
  name: string
  size?: 'sm' | 'md' | 'lg'
  accent?: 'navy' | 'emerald' | 'amber' | 'crimson'
  statusDot?: 'Present' | 'Late' | 'Half-Day' | 'On Leave' | 'Absent'
  inverted?: boolean
}> = ({ name, size = 'md', accent = 'navy', statusDot, inverted = false }) => {
  const sizeClass = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-16 w-16 text-xl',
  }[size]
  const toneClass = inverted
    ? 'border-white/50 bg-white text-[#0F2557]'
    : {
        navy: 'border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] text-[#0F2557]',
        emerald: 'border-[#86EFAC] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] text-[#15803D]',
        amber: 'border-[#FCD34D] bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] text-[#B45309]',
        crimson: 'border-[#FCA5A5] bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] text-[#B91C1C]',
      }[accent]
  const dotColor = statusDot
    ? {
        Present: 'bg-[#16A34A]',
        Late: 'bg-[#D97706]',
        'Half-Day': 'bg-[#D97706]',
        'On Leave': 'bg-[#6366F1]',
        Absent: 'bg-[#DC2626]',
      }[statusDot]
    : null

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-sm border font-display font-bold tracking-wider shadow-[0_2px_0_rgba(15,37,87,0.08)] select-none ${sizeClass} ${toneClass}`}
    >
      {getInitials(name)}
      {dotColor && (
        <span
          className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 ${
            inverted ? 'border-[#0F2557]' : 'border-white'
          } ${dotColor}`}
          title={statusDot}
        />
      )}
    </div>
  )
}

const STATUS_STYLES: Record<string, string> = {
  Present: 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]',
  Active: 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]',
  Approved: 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]',
  Paid: 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]',
  Deducted: 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]',
  Completed: 'border-[#93C5FD] bg-[#DBEAFE] text-[#1E3A8A]',
  Reimbursed: 'border-[#93C5FD] bg-[#DBEAFE] text-[#1E3A8A]',
  Late: 'border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]',
  Pending: 'border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]',
  Upcoming: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  'Half-Day': 'border-[#FDBA74] bg-[#FFEDD5] text-[#C2410C]',
  Absent: 'border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]',
  Rejected: 'border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]',
  'On Leave': 'border-[#C7D2FE] bg-[#E0E7FF] text-[#3730A3]',
  IT: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#0F2557]',
  'Non-IT': 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
  'One-Time': 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]',
  Recurring: 'border-[#93C5FD] bg-[#DBEAFE] text-[#0F2557]',
}

export const StatusBadge: React.FC<{ label: string; dot?: boolean; className?: string }> = ({
  label,
  dot = true,
  className = '',
}) => {
  const tone = STATUS_STYLES[label] || 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] ${tone} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {label}
    </span>
  )
}

export const ModalShell: React.FC<{
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  maxWidth?: string
  children: React.ReactNode
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2557]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={`animate-fade-up w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-t-xl border border-[#CBD5E1] bg-white shadow-[0_24px_70px_rgba(15,37,87,0.3)] sm:rounded-lg`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E2E8F0] bg-[#0F2557] px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-[0.06em] text-white">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 font-mono text-[11px] text-blue-200">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export const ToastStack: React.FC<{
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null
  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />,
    error: <XCircle className="h-4 w-4 text-[#DC2626]" />,
    warning: <AlertTriangle className="h-4 w-4 text-[#D97706]" />,
    info: <Info className="h-4 w-4 text-[#0F2557]" />,
  }
  const borderMap = {
    success: 'border-[#16A34A] border-l-4',
    error: 'border-[#DC2626] border-l-4',
    warning: 'border-[#D97706] border-l-4',
    info: 'border-[#0F2557] border-l-4',
  }
  return (
    <div className="pointer-events-none fixed bottom-24 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 lg:bottom-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto animate-fade-up flex items-start gap-3 rounded-sm border border-[#CBD5E1] bg-white px-3.5 py-3 shadow-[0_10px_28px_rgba(15,37,87,0.18)] ${borderMap[t.type]}`}
        >
          <div className="mt-0.5 shrink-0">{iconMap[t.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-[#0F172A]">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-[11px] text-[#475569]">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[#94A3B8] hover:text-[#0F172A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
