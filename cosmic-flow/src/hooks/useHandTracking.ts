import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CAMFLOW_CONFIG } from '../config/camflow';
import type {
  CamFlowGestureEvent,
  CamFlowPointer,
  FingertipMarker,
  HandTrackingState,
  HandTrackingStatus,
} from '../types/camflow';

type Landmark2D = { x: number; y: number };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const distance2D = (a: Landmark2D, b: Landmark2D) => Math.hypot(a.x - b.x, a.y - b.y);

const isFingerExtended = (landmarks: Landmark2D[], tip: number, pip: number) => {
  return landmarks[tip].y < landmarks[pip].y;
};

const isOpenPalm = (landmarks: Landmark2D[]) => {
  const extendedFingers = [
    isFingerExtended(landmarks, 8, 6),
    isFingerExtended(landmarks, 12, 10),
    isFingerExtended(landmarks, 16, 14),
    isFingerExtended(landmarks, 20, 18),
  ].filter(Boolean).length;

  const spread =
    distance2D(landmarks[8], landmarks[12]) +
    distance2D(landmarks[12], landmarks[16]) +
    distance2D(landmarks[16], landmarks[20]);

  return extendedFingers >= 4 && spread > 0.18;
};

const createAmbientPointer = (timeMs: number): CamFlowPointer => {
  const t = timeMs * 0.001;
  return {
    x: clamp01(0.5 + Math.cos(t * 0.43) * 0.34 + Math.sin(t * 0.91) * 0.08),
    y: clamp01(0.5 + Math.sin(t * 0.37) * 0.31 + Math.cos(t * 0.63) * 0.05),
    confidence: 1,
    source: 'ambient',
  };
};

const initialState: HandTrackingState = {
  pointer: null,
  marker: null,
  gesture: null,
  status: 'requesting-camera',
  message: 'Camera',
  fallbackMouse: false,
  cameraReady: false,
};

export function useHandTracking(videoRef: React.RefObject<HTMLVideoElement | null>): HandTrackingState {
  const [state, setState] = useState<HandTrackingState>(initialState);
  const filteredRef = useRef<{ x: number; y: number } | null>(null);
  const velocityRef = useRef({ x: 0, y: 0 });
  const lastSeenAtRef = useRef<number | null>(null);
  const lastFrameAtRef = useRef<number | null>(null);
  const lostStartedAtRef = useRef<number | null>(null);
  const lastInferenceAtRef = useRef(0);
  const pinchActiveRef = useRef(false);
  const openPalmActiveRef = useRef(false);
  const lastGestureAtRef = useRef(0);
  const gestureIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let animationFrame = 0;
    let fallbackTimer = 0;
    let stream: MediaStream | null = null;
    let handLandmarker: HandLandmarker | null = null;

    const setStatus = (
      status: HandTrackingStatus,
      message: string,
      extras: Partial<HandTrackingState> = {},
    ) => {
      if (!cancelled) {
        setState((current) => ({ ...current, status, message, ...extras }));
      }
    };

    const enableMouseFallback = (message: string) => {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(() => {
        setStatus('fallback', message, {
          pointer: null,
          marker: null,
          gesture: null,
          fallbackMouse: true,
        });
      }, 3000);
    };

    const detectGesture = (
      landmarks: Landmark2D[],
      pointer: CamFlowPointer,
      confidence: number,
      now: number,
    ): CamFlowGestureEvent | null => {
      const pinching = distance2D(landmarks[4], landmarks[8]) < CAMFLOW_CONFIG.pinchDistanceThreshold;
      const openPalm = !pinching && isOpenPalm(landmarks);
      const cooldownReady = now - lastGestureAtRef.current > CAMFLOW_CONFIG.gestureCooldownMs;
      let gesture: CamFlowGestureEvent | null = null;

      if (pinching && !pinchActiveRef.current && cooldownReady) {
        lastGestureAtRef.current = now;
        gesture = {
          id: ++gestureIdRef.current,
          type: 'attractor',
          pointer,
          confidence,
          label: 'Pinch attractor',
        };
      } else if (openPalm && !openPalmActiveRef.current && cooldownReady) {
        lastGestureAtRef.current = now;
        gesture = {
          id: ++gestureIdRef.current,
          type: 'repulsor',
          pointer,
          confidence,
          label: 'Palm repulsor',
        };
      }

      pinchActiveRef.current = pinching;
      openPalmActiveRef.current = openPalm;

      return gesture;
    };

    const createLandmarker = async (delegate: 'GPU' | 'CPU') => {
      const vision = await FilesetResolver.forVisionTasks(
        `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${CAMFLOW_CONFIG.mediapipeVersion}/wasm`,
      );

      return HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: CAMFLOW_CONFIG.handModelUrl,
          delegate,
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: CAMFLOW_CONFIG.minHandDetectionConfidence,
        minHandPresenceConfidence: CAMFLOW_CONFIG.minHandPresenceConfidence,
        minTrackingConfidence: CAMFLOW_CONFIG.minTrackingConfidence,
      });
    };

    const publishMissingHand = (now: number) => {
      const lastSeenAt = lastSeenAtRef.current;
      if (lostStartedAtRef.current === null) {
        lostStartedAtRef.current = now;
      }

      if (lastSeenAt !== null && filteredRef.current) {
        const elapsedSinceSeen = now - lastSeenAt;
        if (elapsedSinceSeen <= CAMFLOW_CONFIG.inertiaDurationMs) {
          const projected = {
            x: clamp01(filteredRef.current.x + velocityRef.current.x * elapsedSinceSeen),
            y: clamp01(filteredRef.current.y + velocityRef.current.y * elapsedSinceSeen),
          };

          setState((current) => ({
            ...current,
            pointer: {
              x: projected.x,
              y: projected.y,
              confidence: Math.max(0, 1 - elapsedSinceSeen / CAMFLOW_CONFIG.inertiaDurationMs),
              source: 'inertia',
            },
            marker: { x: projected.x, y: projected.y, confidence: 0.5, visible: false },
            status: 'lost',
            message: 'Drifting',
          }));
          return;
        }
      }

      const elapsedLost = now - lostStartedAtRef.current;
      if (elapsedLost >= CAMFLOW_CONFIG.ambientDelayMs) {
        setState((current) => ({
          ...current,
          pointer: createAmbientPointer(now),
          marker: null,
          status: 'ambient',
          message: 'Ambient',
        }));
        return;
      }

      setState((current) => ({
        ...current,
        pointer: null,
        marker: null,
        status: 'lost',
        message: 'Searching',
      }));
    };

    const loop = () => {
      if (cancelled || !handLandmarker || !videoRef.current) return;

      const video = videoRef.current;
      const now = performance.now();

      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        animationFrame = requestAnimationFrame(loop);
        return;
      }

      if (now - lastInferenceAtRef.current >= CAMFLOW_CONFIG.inferenceIntervalMs) {
        lastInferenceAtRef.current = now;
        const result = handLandmarker.detectForVideo(video, now);
        const landmarks = result.landmarks?.[0];
        const fingertip = landmarks?.[8];

        if (landmarks && fingertip) {
          const raw = {
            x: clamp01(1 - fingertip.x),
            y: clamp01(fingertip.y),
          };
          const previous = filteredRef.current;
          const previousFrameAt = lastFrameAtRef.current ?? now;
          const elapsed = Math.max(1, now - previousFrameAt);

          const filtered = previous
            ? {
                x: CAMFLOW_CONFIG.emaAlpha * raw.x + (1 - CAMFLOW_CONFIG.emaAlpha) * previous.x,
                y: CAMFLOW_CONFIG.emaAlpha * raw.y + (1 - CAMFLOW_CONFIG.emaAlpha) * previous.y,
              }
            : raw;

          velocityRef.current = previous
            ? {
                x: (filtered.x - previous.x) / elapsed,
                y: (filtered.y - previous.y) / elapsed,
              }
            : { x: 0, y: 0 };

          filteredRef.current = filtered;
          lastSeenAtRef.current = now;
          lastFrameAtRef.current = now;
          lostStartedAtRef.current = null;

          const confidence = result.handedness?.[0]?.[0]?.score ?? 1;
          const pointer: CamFlowPointer = {
            x: filtered.x,
            y: filtered.y,
            confidence,
            source: 'hand',
          };
          const marker: FingertipMarker = {
            x: filtered.x,
            y: filtered.y,
            confidence,
            visible: true,
          };
          const gesture = detectGesture(landmarks, pointer, confidence, now);

          setState((current) => ({
            ...current,
            pointer,
            marker,
            gesture: gesture ?? current.gesture,
            status: 'tracking',
            message:
              gesture?.label ??
              (confidence >= CAMFLOW_CONFIG.confidentMarkerThreshold ? 'Tracking' : 'Hold still'),
            fallbackMouse: false,
            cameraReady: true,
          }));
        } else {
          pinchActiveRef.current = false;
          openPalmActiveRef.current = false;
          publishMissingHand(now);
        }
      }

      animationFrame = requestAnimationFrame(loop);
    };

    const start = async () => {
      const video = videoRef.current;
      if (!video) return;

      try {
        setStatus('requesting-camera', 'Camera');
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) return;

        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        await video.play();

        setStatus('loading-model', 'Loading', { cameraReady: true });

        try {
          handLandmarker = await createLandmarker('GPU');
        } catch {
          handLandmarker = await createLandmarker('CPU');
        }

        if (cancelled) return;
        loop();
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Camera unavailable';
        setStatus('error', message, {
          pointer: null,
          marker: null,
          gesture: null,
          cameraReady: false,
        });
        enableMouseFallback('Mouse mode');
      }
    };

    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
      window.clearTimeout(fallbackTimer);
      handLandmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [videoRef]);

  return state;
}
