/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { Particles } from './Particles';
import { ForceFields } from './ForceFields';
import { OtherPlayers, LocalCursor } from './OtherPlayers';
import { CAMFLOW_CONFIG } from '../config/camflow';
import type { CamFlowGestureEvent, CamFlowPointer } from '../types/camflow';

type InputMode = 'camera' | 'mouse';

function SceneInteraction({
  mousePosRef,
  enabled,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
  enabled: boolean;
}) {
  const sendCursor = useGameStore((state) => state.sendCursor);
  const addForce = useGameStore((state) => state.addForce);
  const { camera, gl } = useThree();

  useEffect(() => {
    if (!enabled) return;

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const updateMousePos = (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const target = new THREE.Vector3();
      raycaster.ray.intersectPlane(plane, target);
      mousePosRef.current = target;
      return target;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const pos = updateMousePos(e.clientX, e.clientY);
      sendCursor({ x: pos.x, y: pos.y, z: pos.z });
    };

    const handlePointerDown = (e: PointerEvent) => {
      window.focus(); // Ensure window has focus for keyboard events
      if (e.button === 0 || e.pointerType === 'touch') {
        const pos = updateMousePos(e.clientX, e.clientY);
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor');
      } else if (e.button === 2) {
        const pos = updateMousePos(e.clientX, e.clientY);
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'repulsor');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (mousePosRef.current) {
          addForce({ x: mousePosRef.current.x, y: mousePosRef.current.y, z: mousePosRef.current.z }, 'repulsor');
        }
      }
    };

    const handleContextMenu = (e: Event) => e.preventDefault();

    // Attach to window to catch everything, even if scaled or outside canvas
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [camera, gl, addForce, sendCursor, mousePosRef, enabled]);

  return null;
}

function TrackedPointerBridge({
  pointer,
  gestureEvent,
  mousePosRef,
  enabled,
}: {
  pointer: CamFlowPointer | null;
  gestureEvent: CamFlowGestureEvent | null;
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
  enabled: boolean;
}) {
  const sendCursor = useGameStore((state) => state.sendCursor);
  const addForce = useGameStore((state) => state.addForce);
  const { camera } = useThree();
  const latestPointerRef = useRef<CamFlowPointer | null>(pointer);
  const latestGestureRef = useRef<CamFlowGestureEvent | null>(gestureEvent);
  const lastGestureIdRef = useRef(0);
  const lastSentAtRef = useRef(0);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    latestPointerRef.current = pointer;
  }, [pointer]);

  useEffect(() => {
    latestGestureRef.current = gestureEvent;
  }, [gestureEvent]);

  useFrame((state) => {
    if (!enabled) return;

    const gesture = latestGestureRef.current;
    const trackedPointer = latestPointerRef.current ?? gesture?.pointer ?? null;
    if (!trackedPointer) {
      mousePosRef.current = null;
      return;
    }

    ndc.set(trackedPointer.x * 2 - 1, -trackedPointer.y * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    raycaster.ray.intersectPlane(plane, target);
    mousePosRef.current = target;

    if (trackedPointer.source !== 'ambient' && state.clock.elapsedTime - lastSentAtRef.current > 0.05) {
      lastSentAtRef.current = state.clock.elapsedTime;
      sendCursor({ x: target.x, y: target.y, z: target.z });
    }

    if (gesture && gesture.id !== lastGestureIdRef.current) {
      lastGestureIdRef.current = gesture.id;
      addForce({ x: target.x, y: target.y, z: target.z }, gesture.type);
    }
  });

  return null;
}

function RotatingStars() {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.02;
      groupRef.current.rotation.x += delta * 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
    </group>
  );
}

export function CosmicCanvas({
  trackedPointer,
  gestureEvent,
  inputMode,
}: {
  trackedPointer: CamFlowPointer | null;
  gestureEvent: CamFlowGestureEvent | null;
  inputMode: InputMode;
}) {
  const mousePosRef = useRef<THREE.Vector3 | null>(null);
  const emissionRate = useMemo(() => {
    if (inputMode === 'mouse') return CAMFLOW_CONFIG.particlesPerFrameTracking;
    if (trackedPointer?.source === 'ambient') return CAMFLOW_CONFIG.particlesPerFrameAmbient;
    if (trackedPointer?.source === 'inertia') return CAMFLOW_CONFIG.particlesPerFrameInertia;
    return CAMFLOW_CONFIG.particlesPerFrameTracking;
  }, [inputMode, trackedPointer?.source]);

  useEffect(() => {
    mousePosRef.current = null;
  }, [inputMode]);

  return (
    <div className="relative h-full w-full bg-black">
      <Canvas camera={{ position: [0, 0, 20], fov: 60 }}>
        <color attach="background" args={['#050510']} />
        
        <ambientLight intensity={0.2} />
        
        <RotatingStars />
        
        <Particles mousePosRef={mousePosRef} emissionRate={emissionRate} />
        <ForceFields />
        <OtherPlayers />
        <LocalCursor mousePosRef={mousePosRef} />
        
        <TrackedPointerBridge
          pointer={trackedPointer}
          gestureEvent={gestureEvent}
          mousePosRef={mousePosRef}
          enabled={inputMode === 'camera'}
        />
        <SceneInteraction mousePosRef={mousePosRef} enabled={inputMode === 'mouse'} />
        
        <EffectComposer>
          <Bloom luminanceThreshold={0.2} mipmapBlur intensity={1.5} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
