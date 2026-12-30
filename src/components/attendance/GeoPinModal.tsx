import React from 'react'
import { ExternalLink, MapPin, ShieldCheck, ShieldAlert } from 'lucide-react'
import type { OfficeSettings, PunchMeta } from '../../types'
import { ModalShell } from '../ui/Primitives'

interface GeoPinModalProps {
  open: boolean
  onClose: () => void
  employeeName: string
  punch?: PunchMeta
  label: string
  settings: OfficeSettings
}

export const GeoPinModal: React.FC<GeoPinModalProps> = ({
  open,
  onClose,
  employeeName,
  punch,
  label,
  settings,
}) => {
  if (!punch) return null
  const inZone = punch.distanceMeters <= settings.allowedRadiusMeters
  const ratio = Math.min(0.88, punch.distanceMeters / Math.max(settings.allowedRadiusMeters * 1.8, 120))
  const pinX = 160 + ratio * 90
  const pinY = 110 - ratio * 48
  const mapsUrl = `https://www.google.com/maps?q=${punch.lat},${punch.lng}`

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`${label} GPS Verification`}
      subtitle={`${employeeName} • ${punch.timeDisplay}`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-sm border border-[#CBD5E1] bg-[#F1F5F9]">
          <svg viewBox="0 0 320 220" className="h-52 w-full">
            <defs>
              <pattern id="gmap" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="320" height="220" fill="#F8FAFC" />
            <rect width="320" height="220" fill="url(#gmap)" />
            {/* Stylized road lines */}
            <path d="M0 150 Q140 120 320 140" fill="none" stroke="#CBD5E1" strokeWidth="5" />
            <path d="M90 0 Q150 110 210 220" fill="none" stroke="#CBD5E1" strokeWidth="4" />
            {/* Geo-fence radius */}
            <circle
              cx="160"
              cy="110"
              r="58"
              fill={inZone ? '#16A34A' : '#DC2626'}
              fillOpacity="0.12"
              stroke={inZone ? '#16A34A' : '#DC2626'}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <line
              x1="160"
              y1="110"
              x2={pinX}
              y2={pinY}
              stroke="#0F2557"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />
            {/* HQ center */}
            <circle cx="160" cy="110" r="6" fill="#0F2557" />
            <text x="160" y="132" textAnchor="middle" fill="#0F2557" fontSize="9" fontFamily="monospace" fontWeight="700">
              HQ ({settings.allowedRadiusMeters}m)
            </text>
            {/* Punch pin */}
            <circle cx={pinX} cy={pinY} r="7" fill={inZone ? '#16A34A' : '#DC2626'} stroke="#FFFFFF" strokeWidth="2" />
            <text x={pinX} y={pinY - 12} textAnchor="middle" fill="#0F172A" fontSize="9" fontFamily="monospace" fontWeight="700">
              {punch.distanceMeters}m
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono text-xs">
          <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[10px] uppercase text-[#64748B]">Latitude</div>
            <div className="mt-1 font-bold text-[#0F172A]">{punch.lat.toFixed(6)}</div>
          </div>
          <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[10px] uppercase text-[#64748B]">Longitude</div>
            <div className="mt-1 font-bold text-[#0F172A]">{punch.lng.toFixed(6)}</div>
          </div>
        </div>

        <div
          className={`flex items-center justify-between rounded-sm border px-3 py-2.5 text-xs ${
            inZone
              ? 'border-[#16A34A]/40 bg-[#DCFCE7] text-[#15803D]'
              : 'border-[#DC2626]/40 bg-[#FEE2E2] text-[#B91C1C]'
          }`}
        >
          <span className="flex items-center gap-2 font-semibold">
            {inZone ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
            {inZone ? 'Verified inside office geo-fence' : 'Outside permitted radius'}
          </span>
          <span className="font-mono font-bold">{punch.distanceMeters}m</span>
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="cred-btn-dark flex w-full items-center justify-center gap-2 rounded-sm py-2.5 font-display text-xs font-bold uppercase tracking-wider"
        >
          <MapPin className="h-3.5 w-3.5 text-[#0F2557]" />
          Open Pin in Google Maps
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </ModalShell>
  )
}
