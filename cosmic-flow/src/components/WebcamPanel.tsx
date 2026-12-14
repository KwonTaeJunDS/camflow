import React, { useEffect, useRef } from 'react';
import { Activity, Camera, MousePointer2, Sparkles } from 'lucide-react';
import { CAMFLOW_CONFIG } from '../config/camflow';
import type { FingertipMarker, HandTrackingState } from '../types/camflow';

interface WebcamPanelProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  tracking: HandTrackingState;
}

function StatusIcon({ tracking }: { tracking: HandTrackingState }) {
  if (tracking.fallbackMouse) return <MousePointer2 size={16} />;
  if (tracking.status === 'ambient') return <Sparkles size={16} />;
  if (tracking.status === 'tracking') return <Activity size={16} />;
  return <Camera size={16} />;
}

function statusClass(tracking: HandTrackingState) {
  if (tracking.fallbackMouse) return 'text-amber-200 bg-amber-400/10 ring-amber-300/20';
  if (tracking.status === 'tracking') return 'text-cyan-100 bg-cyan-400/10 ring-cyan-300/20';
  if (tracking.status === 'ambient') return 'text-fuchsia-100 bg-fuchsia-400/10 ring-fuchsia-300/20';
  if (tracking.status === 'error') return 'text-rose-100 bg-rose-400/10 ring-rose-300/20';
  return 'text-slate-100 bg-white/10 ring-white/15';
}

function drawOverlay(canvas: HTMLCanvasElement | null, marker: FingertipMarker | null) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const context = canvas.getContext('2d');
  if (!context) return;

  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);

  if (!marker?.visible) return;

  const x = marker.x * width;
  const y = marker.y * height;
  const confident = marker.confidence >= CAMFLOW_CONFIG.confidentMarkerThreshold;
  const color = confident ? '#22d3ee' : '#fb7185';
  const softColor = confident ? 'rgba(34, 211, 238, 0.2)' : 'rgba(251, 113, 133, 0.22)';

  context.save();
  context.shadowColor = color;
  context.shadowBlur = 24;
  context.strokeStyle = softColor;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, 28, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, 8, 0, Math.PI * 2);
  context.fill();

  context.shadowBlur = 12;
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(x - 18, y);
  context.lineTo(x - 10, y);
  context.moveTo(x + 10, y);
  context.lineTo(x + 18, y);
  context.moveTo(x, y - 18);
  context.lineTo(x, y - 10);
  context.moveTo(x, y + 10);
  context.lineTo(x, y + 18);
  context.stroke();
  context.restore();
}

export function WebcamPanel({ videoRef, tracking }: WebcamPanelProps) {
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const markerRef = useRef<FingertipMarker | null>(tracking.marker);

  useEffect(() => {
    markerRef.current = tracking.marker;
    drawOverlay(overlayRef.current, tracking.marker);
  }, [tracking.marker]);

  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;

    drawOverlay(canvas, markerRef.current);
    const observer = new ResizeObserver(() => drawOverlay(canvas, markerRef.current));
    observer.observe(canvas);

    return () => observer.disconnect();
  }, []);

  return (
    <section className="relative h-full min-h-[240px] overflow-hidden bg-[#07080d]">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full scale-x-[-1] object-cover"
        autoPlay
        muted
        playsInline
      />
      <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/35 to-transparent" />

      <div className="absolute left-4 top-4 flex max-w-[calc(100%-2rem)] items-center gap-2">
        <div className={`flex min-w-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-medium ring-1 backdrop-blur-md ${statusClass(tracking)}`}>
          <StatusIcon tracking={tracking} />
          <span className="truncate">{tracking.message}</span>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 h-2 w-2 rounded-full bg-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.9)]" />
    </section>
  );
}
