import React, { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, MapPin, RefreshCw, ShieldCheck, ScanFace } from 'lucide-react'
import { formatTime12, generateSelfieSvg } from '../../utils/calculations'
import { ModalShell } from '../ui/Primitives'

interface SelfieModalProps {
  open: boolean
  onClose: () => void
  onCapture: (selfieUrl: string) => void
  employeeName: string
  mode: 'CHECK-IN' | 'CHECK-OUT' | 'FACE-REGISTER'
  coordsLabel?: string
  distanceMeters?: number
}

export const SelfieModal: React.FC<SelfieModalProps> = ({
  open,
  onClose,
  onCapture,
  employeeName,
  mode,
  coordsLabel = '17.4435, 78.3772',
  distanceMeters = 0,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)

  useEffect(() => {
    if (!open) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      setCameraReady(false)
      setPreviewUrl(null)
      setCameraError(null)
      return
    }

    let cancelled = false
    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live camera unavailable — Studio Face-Scan Simulator active.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        setCameraReady(true)
        setCameraError(null)
      } catch {
        setCameraError('Camera permission denied or no webcam detected — using instant Studio Biometric Capture.')
      }
    }

    startCamera()
    return () => {
      cancelled = true
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [open])

  const initials = employeeName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AW'

  const captureFrame = () => {
    setScanning(true)
    const timeStr = formatTime12(new Date())
    const accent = mode === 'CHECK-OUT' ? '#0F2557' : '#16A34A'

    window.setTimeout(() => {
      if (cameraReady && videoRef.current && videoRef.current.videoWidth > 0) {
        const canvas = document.createElement('canvas')
        canvas.width = 480
        canvas.height = 540
        const ctx = canvas.getContext('2d')
        if (ctx) {
          // Draw mirrored selfie
          ctx.fillStyle = '#0B1120'
          ctx.fillRect(0, 0, 480, 540)
          ctx.save()
          ctx.translate(480, 0)
          ctx.scale(-1, 1)
          const vw = videoRef.current.videoWidth
          const vh = videoRef.current.videoHeight
          const scale = Math.max(480 / vw, 540 / vh)
          const dw = vw * scale
          const dh = vh * scale
          ctx.drawImage(videoRef.current, (480 - dw) / 2, (540 - dh) / 2, dw, dh)
          ctx.restore()

          // Watermark strip
          ctx.fillStyle = 'rgba(10,10,10,0.88)'
          ctx.fillRect(16, 446, 448, 78)
          ctx.strokeStyle = accent
          ctx.lineWidth = 2
          ctx.strokeRect(16, 446, 448, 78)

          ctx.fillStyle = '#F1F5F9'
          ctx.font = 'bold 18px sans-serif'
          ctx.fillText(employeeName, 32, 474)
          ctx.fillStyle = '#0F2557'
          ctx.font = 'bold 13px monospace'
          ctx.fillText(`${mode} • ${timeStr} • ${distanceMeters}m from HQ`, 32, 496)
          ctx.fillStyle = '#9CA3AF'
          ctx.font = '12px monospace'
          ctx.fillText(`GPS: ${coordsLabel}`, 32, 514)

          setPreviewUrl(canvas.toDataURL('image/jpeg', 0.85))
          setScanning(false)
          return
        }
      }

      // High-craft simulated biometric snapshot fallback
      const simulated = generateSelfieSvg(
        employeeName,
        initials,
        timeStr,
        coordsLabel,
        accent,
        mode === 'FACE-REGISTER' ? 'FACE-ID' : mode
      )
      setPreviewUrl(simulated)
      setScanning(false)
    }, 650)
  }

  const handleConfirm = () => {
    if (!previewUrl) return
    onCapture(previewUrl)
    onClose()
  }

  const titleMap = {
    'CHECK-IN': 'Live Selfie Punch-In',
    'CHECK-OUT': 'Live Selfie Punch-Out',
    'FACE-REGISTER': 'Biometric Face-Scan Registration',
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={titleMap[mode]}
      subtitle={`${employeeName} • GPS ${coordsLabel}${mode !== 'FACE-REGISTER' ? ` • ${distanceMeters}m from HQ` : ''}`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="relative aspect-[4/4.5] w-full overflow-hidden rounded-sm border-2 border-[#CBD5E1] bg-[#070D19]">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Captured selfie verification"
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full -scale-x-100 object-cover ${cameraReady ? 'opacity-100' : 'opacity-0'}`}
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(15, 37, 87,0.12),#070D19_70%)] p-6 text-center">
                  <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-dashed border-[#0F2557]/60 bg-[#F8FAFC]">
                    <ScanFace className="h-14 w-14 text-[#0F2557]" />
                  </div>
                  <p className="mt-4 font-display text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                    Biometric Frame Ready
                  </p>
                  <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#64748B]">
                    {cameraError || 'Requesting front camera permission...'}
                  </p>
                </div>
              )}

              {/* HUD framing corners */}
              <div className="pointer-events-none absolute inset-5">
                <div className="absolute left-0 top-0 h-8 w-8 border-l-2 border-t-2 border-[#0F2557]" />
                <div className="absolute right-0 top-0 h-8 w-8 border-r-2 border-t-2 border-[#0F2557]" />
                <div className="absolute bottom-0 left-0 h-8 w-8 border-b-2 border-l-2 border-[#0F2557]" />
                <div className="absolute bottom-0 right-0 h-8 w-8 border-b-2 border-r-2 border-[#0F2557]" />
              </div>

              {/* Scanning beam */}
              <div
                className={`pointer-events-none absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-[#0F2557] to-transparent shadow-[0_0_16px_#0F2557] ${scanning ? 'animate-scan-line' : 'animate-scan-line opacity-60'}`}
              />

              {/* Top live pill */}
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-sm border border-[#16A34A]/50 bg-black/80 px-2.5 py-1 font-mono text-[10px] font-bold text-[#15803D]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16A34A]" />
                {cameraReady ? 'FRONT CAM LIVE' : 'STUDIO SCAN MODE'}
              </div>

              {mode !== 'FACE-REGISTER' && (
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-sm border border-[#CBD5E1] bg-black/85 px-3 py-2 font-mono text-[10px]">
                  <span className="flex items-center gap-1 text-[#0F2557]">
                    <MapPin className="h-3 w-3" /> {coordsLabel}
                  </span>
                  <span className="text-[#16A34A] font-bold">{distanceMeters}m IN ZONE</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#475569]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F2557]" />
          <span>
            {mode === 'FACE-REGISTER'
              ? 'Stored securely as your attendance verification template.'
              : 'Photo is watermarked with exact timestamp & GPS coordinates.'}
          </span>
        </div>

        {previewUrl ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="cred-btn-dark flex items-center justify-center gap-2 rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
            >
              <RefreshCw className="h-4 w-4" /> Retake
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="cred-btn-gold flex items-center justify-center gap-2 rounded-sm py-3 font-display text-xs font-bold uppercase tracking-wider"
            >
              <CheckCircle2 className="h-4 w-4" />
              {mode === 'FACE-REGISTER' ? 'Save Face ID' : `Confirm ${mode}`}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={scanning}
            onClick={captureFrame}
            className="cred-btn-gold flex w-full items-center justify-center gap-2 rounded-sm py-3.5 font-display text-xs font-bold uppercase tracking-[0.12em]"
          >
            <Camera className="h-4 w-4" />
            {scanning ? 'Scanning Face...' : 'Capture Verified Selfie'}
          </button>
        )}
      </div>
    </ModalShell>
  )
}
