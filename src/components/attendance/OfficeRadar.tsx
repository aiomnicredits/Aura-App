import React from 'react'
import { Crosshair, Lock, MapPin, Navigation, Radio, ShieldCheck } from 'lucide-react'
import type { OfficeSettings } from '../../types'

interface OfficeRadarProps {
  settings: OfficeSettings
  distanceMeters: number
  useRealGps: boolean
  gpsLoading?: boolean
  onSimulateInside: () => void
  onSimulateOutside: () => void
  onSliderChange: (meters: number) => void
  onFetchRealGps: () => void
}

export const OfficeRadar: React.FC<OfficeRadarProps> = ({
  settings,
  distanceMeters,
  useRealGps,
  gpsLoading = false,
  onSimulateInside,
  onSimulateOutside,
  onSliderChange,
  onFetchRealGps,
}) => {
  const insideZone = distanceMeters <= settings.allowedRadiusMeters
  const maxVisualRange = Math.max(settings.allowedRadiusMeters * 2.2, 200)
  const clampedRatio = Math.min(0.92, distanceMeters / maxVisualRange)
  const dotRadiusPct = clampedRatio * 44 // % of SVG viewBox (half width is 50)
  const angleRad = (-38 * Math.PI) / 180
  const dotX = 50 + Math.cos(angleRad) * dotRadiusPct
  const dotY = 50 + Math.sin(angleRad) * dotRadiusPct
  const fenceRadiusPct = Math.min(40, (settings.allowedRadiusMeters / maxVisualRange) * 44)

  const accent = insideZone ? '#16A34A' : '#DC2626'

  return (
    <div className="cred-card relative overflow-hidden rounded-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-[#0F2557]" />
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A]">
              Live Office Radar
            </h3>
            <p className="font-mono text-[10px] text-[#64748B]">
              {settings.officeName} • {settings.allowedRadiusMeters}m Geo-Fence
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
            insideZone
              ? 'border-[#16A34A]/50 bg-[#DCFCE7] text-[#15803D]'
              : 'border-[#DC2626]/50 bg-[#FEE2E2] text-[#B91C1C]'
          }`}
        >
          {insideZone ? <ShieldCheck className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {insideZone ? 'INSIDE ZONE' : 'OUTSIDE ZONE'}
        </span>
      </div>

      {/* Radar Visual */}
      <div className="relative mx-auto my-5 flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
        {/* Expanding pulse */}
        <div
          className="animate-radar-pulse absolute rounded-full border"
          style={{
            width: `${fenceRadiusPct * 2}%`,
            height: `${fenceRadiusPct * 2}%`,
            borderColor: accent,
            opacity: 0.45,
          }}
        />

        {/* Rotating conic sweep */}
        <div
          className="animate-radar-sweep pointer-events-none absolute inset-2 rounded-full opacity-35"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, transparent 285deg, ${insideZone ? 'rgba(16,185,129,0.55)' : 'rgba(239,68,68,0.45)'} 360deg)`,
          }}
        />

        <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full">
          {/* Outer range rings */}
          <circle cx="50" cy="50" r="46" fill="#F8FAFC" fillOpacity="0.92" stroke="#CBD5E1" strokeWidth="0.7" />
          <circle cx="50" cy="50" r="35" fill="none" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="1.5 2" />
          <circle cx="50" cy="50" r="22" fill="none" stroke="#CBD5E1" strokeWidth="0.5" />

          {/* Crosshair axes */}
          <line x1="50" y1="4" x2="50" y2="96" stroke="#E2E8F0" strokeWidth="0.4" />
          <line x1="4" y1="50" x2="96" y2="50" stroke="#E2E8F0" strokeWidth="0.4" />

          {/* Allowed geo-fence circle */}
          <circle
            cx="50"
            cy="50"
            r={fenceRadiusPct}
            fill={accent}
            fillOpacity="0.12"
            stroke={accent}
            strokeWidth="1.2"
            strokeDasharray="2.5 1.8"
          />

          {/* Distance vector line */}
          <line
            x1="50"
            y1="50"
            x2={dotX}
            y2={dotY}
            stroke={accent}
            strokeWidth="0.7"
            strokeDasharray="1.2 1.2"
            opacity="0.9"
          />

          {/* Center HQ pin */}
          <circle cx="50" cy="50" r="3.4" fill="#0F2557" />
          <circle cx="50" cy="50" r="6" fill="none" stroke="#0F2557" strokeWidth="0.6" opacity="0.5" />

          {/* Employee live marker */}
          <circle cx={dotX} cy={dotY} r="3.1" fill={accent} stroke="#FFFFFF" strokeWidth="1" />
          <circle cx={dotX} cy={dotY} r="5.5" fill="none" stroke={accent} strokeWidth="0.5" opacity="0.75" />
        </svg>

        {/* Center distance readout */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm border border-[#CBD5E1] bg-white/95 px-3 py-1 font-mono text-[11px] font-bold">
          <span className={insideZone ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
            {distanceMeters}m
          </span>
          <span className="text-[#64748B]"> / {settings.allowedRadiusMeters}m limit</span>
        </div>
      </div>

      {/* Coords summary */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[10px]">
        <span className="flex items-center gap-1.5 text-[#475569]">
          <MapPin className="h-3.5 w-3.5 text-[#0F2557]" />
          HQ: {settings.lat.toFixed(4)}, {settings.lng.toFixed(4)}
        </span>
        <span className="text-[#0F2557]">
          {useRealGps ? 'LIVE DEVICE GPS' : 'DEMO RADAR SIM'}
        </span>
      </div>

      {/* Demo Distance Controls + Real GPS */}
      <div className="space-y-2.5 border-t border-[#E2E8F0] pt-3">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#64748B]">
          <span className="uppercase tracking-wider">Test Geo-Fence Distance</span>
          <span className="font-bold text-[#0F172A]">{distanceMeters}m</span>
        </div>
        <input
          type="range"
          min={5}
          max={220}
          value={Math.min(220, distanceMeters)}
          onChange={(e) => onSliderChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-sm bg-[#283959] accent-[#0F2557]"
        />
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onSimulateInside}
            className={`rounded-sm border px-2 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
              insideZone && !useRealGps
                ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:border-[#16A34A]/60'
            }`}
          >
            <Crosshair className="mx-auto mb-0.5 h-3 w-3" />
            Inside (24m)
          </button>
          <button
            type="button"
            onClick={onSimulateOutside}
            className={`rounded-sm border px-2 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
              !insideZone && !useRealGps
                ? 'border-[#DC2626] bg-[#FEE2E2] text-[#B91C1C]'
                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:border-[#DC2626]/60'
            }`}
          >
            <Lock className="mx-auto mb-0.5 h-3 w-3" />
            Outside (165m)
          </button>
          <button
            type="button"
            onClick={onFetchRealGps}
            disabled={gpsLoading}
            className={`rounded-sm border px-2 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
              useRealGps
                ? 'border-[#0F2557] bg-[#DBEAFE] text-[#1E3A8A]'
                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:border-[#0F2557]/60'
            }`}
          >
            <Navigation className="mx-auto mb-0.5 h-3 w-3" />
            {gpsLoading ? 'Locating...' : 'Real GPS'}
          </button>
        </div>
      </div>
    </div>
  )
}
