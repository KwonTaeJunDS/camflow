/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useEffect, useRef } from 'react';
import { CosmicCanvas } from './components/CosmicCanvas';
import { WebcamPanel } from './components/WebcamPanel';
import { useGameStore } from './store/useGameStore';
import { Users } from 'lucide-react';
import { useHandTracking } from './hooks/useHandTracking';

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const connect = useGameStore((state) => state.connect);
  const disconnect = useGameStore((state) => state.disconnect);
  const players = useGameStore((state) => state.players);
  const myColor = useGameStore((state) => state.myColor);
  const tracking = useHandTracking(videoRef);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  const playerCount = Object.keys(players).length + 1;
  const inputMode = tracking.fallbackMouse ? 'mouse' : 'camera';

  return (
    <main className="flex h-screen w-screen flex-col overflow-hidden bg-black text-white md:flex-row">
      <section className="relative h-[62vh] min-h-[360px] md:h-full md:basis-[60%]">
        <CosmicCanvas
          trackedPointer={tracking.pointer}
          gestureEvent={tracking.gesture}
          inputMode={inputMode}
        />

        <div className="pointer-events-none absolute left-5 top-5 z-10 flex max-w-[calc(100%-2.5rem)] flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-normal text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-indigo-200 to-fuchsia-200 md:text-3xl">
            CamFlow
          </h1>

          {myColor && (
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-slate-100 ring-1 ring-white/10 backdrop-blur-md">
              <div
                className="h-2.5 w-2.5 rounded-full shadow-[0_0_14px_rgba(255,255,255,0.65)]"
                style={{ backgroundColor: myColor }}
              />
              <span>Live Color</span>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute right-5 top-5 z-10 flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-slate-100 ring-1 ring-white/10 backdrop-blur-md">
          <Users size={15} className="text-cyan-200" />
          <span>{playerCount}</span>
        </div>
      </section>

      <section className="relative h-[38vh] min-h-[240px] md:h-full md:basis-[40%]">
        <WebcamPanel videoRef={videoRef} tracking={tracking} />
      </section>
    </main>
  );
}
