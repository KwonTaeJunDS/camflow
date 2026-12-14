export type CamFlowPointerSource = 'hand' | 'inertia' | 'ambient';

export interface CamFlowPointer {
  x: number;
  y: number;
  confidence: number;
  source: CamFlowPointerSource;
}

export interface FingertipMarker {
  x: number;
  y: number;
  confidence: number;
  visible: boolean;
}

export interface CamFlowGestureEvent {
  id: number;
  type: 'attractor' | 'repulsor';
  pointer: CamFlowPointer;
  confidence: number;
  label: string;
}

export type HandTrackingStatus =
  | 'requesting-camera'
  | 'loading-model'
  | 'tracking'
  | 'lost'
  | 'ambient'
  | 'fallback'
  | 'error';

export interface HandTrackingState {
  pointer: CamFlowPointer | null;
  marker: FingertipMarker | null;
  gesture: CamFlowGestureEvent | null;
  status: HandTrackingStatus;
  message: string;
  fallbackMouse: boolean;
  cameraReady: boolean;
}
