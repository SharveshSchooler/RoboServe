/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Pause,
  Play,
  Sparkles,
  Utensils,
  Volume2,
  Wrench,
} from 'lucide-react';
import { BistroGameCanvas } from './components/BistroGameCanvas';
import {
  CameraViewMode,
  DishDefinition,
  FloorSpill,
  RobotTelemetry,
  TableOrder,
  TrayItem,
} from './types/game';

export default function App() {
  const [cameraMode, setCameraMode] = useState<CameraViewMode>('chase');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [mopEnabled, setMopEnabled] = useState<boolean>(true);
  const [showHardwareModal, setShowHardwareModal] = useState<boolean>(false);

  const [score, setScore] = useState<number>(0);
  const [tips, setTips] = useState<number>(0);
  const [servedTotal, setServedTotal] = useState<number>(0);
  const [lastBanner, setLastBanner] = useState<{
    message: string;
    isPenalty: boolean;
  }>({
    message:
      'Drive to the Kitchen Pass (North Counter) and press [E] or [Space] to load dishes onto your dual L-trays.',
    isPenalty: false,
  });

  const [telemetry, setTelemetry] = useState<RobotTelemetry>({
    speedKmh: 0,
    headingDeg: 0,
    chassisPitchDeg: 0,
    chassisRollDeg: 0,
    trayStabilityPct: 100,
    mopActive: true,
    servoArmState: 'idle',
    nearestZone: {
      type: 'none',
      label: 'Ready at Kitchen Pass',
      distance: 0,
      canInteract: false,
    },
  });

  const [tables, setTables] = useState<TableOrder[]>([]);
  const [trays, setTrays] = useState<(TrayItem | null)[]>([null, null]);
  const [counterPass, setCounterPass] = useState<DishDefinition[]>([]);
  const [spills, setSpills] = useState<FloorSpill[]>([]);

  const actionTriggerRef = useRef<(() => void) | null>(null);
  const waveTriggerRef = useRef<(() => void) | null>(null);

  const handleScoreEvent = useCallback(
    (deltaScore: number, deltaTips: number, message: string, isPenalty = false) => {
      setScore((prev) => Math.max(0, prev + deltaScore));
      if (deltaTips > 0) {
        setTips((prev) => prev + deltaTips);
        setServedTotal((prev) => prev + 1);
      }
      setLastBanner({ message, isPenalty });
    },
    []
  );

  const activeTableOrders = tables.filter((t) => t.activeDish !== null);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0B0F17] select-none">
      {/* FULL-VIEWPORT 3D WEBGL PHYSICS CANVAS */}
      <BistroGameCanvas
        cameraMode={cameraMode}
        isPaused={isPaused}
        mopEnabled={mopEnabled}
        onToggleMop={() => setMopEnabled((m) => !m)}
        onUpdateTelemetry={setTelemetry}
        onUpdateTables={setTables}
        onUpdateTray={setTrays}
        onUpdateCounterPass={setCounterPass}
        onUpdateSpills={setSpills}
        onScoreEvent={handleScoreEvent}
        actionTriggerRef={actionTriggerRef}
        waveTriggerRef={waveTriggerRef}
      />

      {/* TOP BAR CONTRACT: 3 ZONES (Brand Title — 4 Nav Controls — 2 Primary Actions) */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-3.5 bg-black/50 backdrop-blur-md border-b border-white/10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setCameraMode('chase');
          }}
          className="text-lg font-bold tracking-tight text-white font-display whitespace-nowrap"
        >
          RoboServe 3D
        </a>

        {/* Zone 2: Clean navigation links / camera & hardware view switches */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setCameraMode('chase')}
            className={`hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
              cameraMode === 'chase' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            Chase Cam
          </button>
          <button
            type="button"
            onClick={() => setCameraMode('overhead')}
            className={`hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
              cameraMode === 'overhead' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            Dining Map
          </button>
          <button
            type="button"
            onClick={() => setCameraMode('inspect')}
            className={`hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
              cameraMode === 'inspect' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            Inspect Avatar
          </button>
          <button
            type="button"
            onClick={() => setShowHardwareModal((v) => !v)}
            className={`hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
              showHardwareModal ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            Robot Specs
          </button>
        </nav>

        {/* Zone 3: 2 primary actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMopEnabled((m) => !m)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              mopEnabled
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200 hover:bg-sky-500/30'
                : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
            }`}
          >
            {mopEnabled ? 'Front Mop: Active' : 'Front Mop: Off'}
          </button>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Resume Shift' : 'Pause Shift'}</span>
          </button>
        </div>
      </header>

      {/* LEFT FLOATING HUD: SCORE, DUAL L-TRAY INVENTORY & CHASSIS BALANCE */}
      <aside className="fixed top-20 left-6 z-10 w-80 pointer-events-auto space-y-3">
        {/* Shift Performance Panel */}
        <div className="bg-black/45 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">Shift Score</span>
            <span className="text-2xl font-bold text-white font-mono-num">
              {score.toLocaleString()} pts
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-white/10">
            <span>Dishes Served: {servedTotal}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-mono-num">Tips: ${tips}</span>
            <span aria-hidden="true">·</span>
            <span>Spills: {spills.length}</span>
          </div>
        </div>

        {/* Dual L-Shaped Serving Arms Payload */}
        <div className="bg-black/45 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white font-display">
              Dual L-Tray Payload
            </h2>
            <span className="text-xs text-slate-400 font-mono-num">
              Balance {telemetry.trayStabilityPct}%
            </span>
          </div>

          <div className="space-y-2.5">
            {[0, 1].map((slotIdx) => {
              const item = trays[slotIdx];
              const label = slotIdx === 0 ? 'Left L-Arm Tray' : 'Right L-Arm Tray';
              return (
                <div
                  key={slotIdx}
                  className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">{label}</div>
                    {item ? (
                      <div className="text-sm font-semibold text-white truncate">
                        {item.dish.name}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 italic">
                        Empty — Load at Kitchen Pass
                      </div>
                    )}
                  </div>
                  {item && (
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono-num text-amber-300">
                        {Math.round(100 - item.spillProgress)}% stable
                      </div>
                      <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full transition-all duration-150 ${
                            item.spillProgress > 60
                              ? 'bg-rose-500'
                              : item.spillProgress > 30
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${Math.max(0, 100 - item.spillProgress)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Kitchen Pass Ready Line */}
          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <div className="text-xs text-slate-400">
              Kitchen Counter Ready Pass (North):
            </div>
            <div className="text-xs text-slate-200 leading-relaxed">
              {counterPass.map((d, idx) => (
                <React.Fragment key={`${d.id}-${idx}`}>
                  {idx > 0 && <span className="mx-1.5 text-slate-500">·</span>}
                  <span>{d.name}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT FLOATING HUD: ACTIVE TABLE ORDERS QUEUE */}
      <aside className="fixed top-20 right-6 z-10 w-80 pointer-events-auto">
        <div className="bg-black/45 backdrop-blur-md border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white font-display">
              Active Table Orders
            </h2>
            <span className="text-xs text-slate-400 font-mono-num">
              {activeTableOrders.length} waiting
            </span>
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {activeTableOrders.map((t) => {
              const isCarried = trays.some(
                (item) => item && item.dish.id === t.activeDish?.id
              );
              return (
                <div
                  key={t.tableId}
                  className={`p-2.5 rounded-lg border transition-colors ${
                    isCarried
                      ? 'bg-emerald-950/40 border-emerald-500/40'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{t.tableName}</span>
                    <span className="font-mono-num text-slate-400">
                      {Math.round(t.patience)}s
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm font-semibold text-amber-300 truncate">
                      {t.activeDish?.name}
                    </span>
                    {isCarried && (
                      <span className="text-xs text-emerald-300 font-medium shrink-0">
                        On Tray
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all duration-150 ${
                        t.patience < 30
                          ? 'bg-rose-500'
                          : t.patience < 60
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                      }`}
                      style={{ width: `${t.patience}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* BOTTOM CONTEXTUAL ACTION BAR & DRIVE CONTROLS */}
      <div className="fixed bottom-5 left-6 right-6 z-10 flex flex-col md:flex-row items-center justify-between gap-4 pointer-events-none">
        {/* Left: Live Chassis Physics Readout */}
        <div className="pointer-events-auto bg-black/50 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2.5 flex items-center gap-4 text-xs text-slate-300">
          <div>
            <span className="text-slate-400">Speed </span>
            <span className="font-mono-num font-semibold text-white">
              {telemetry.speedKmh.toFixed(1)} km/h
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <div>
            <span className="text-slate-400">Pitch/Roll </span>
            <span className="font-mono-num text-white">
              {telemetry.chassisPitchDeg.toFixed(1)}° / {telemetry.chassisRollDeg.toFixed(1)}°
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <button
            type="button"
            onClick={() => waveTriggerRef.current?.()}
            className="text-amber-300 hover:text-amber-200 font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>[Q] Servo Wave</span>
          </button>
        </div>

        {/* Center: Interactive Contextual Action Prompt */}
        <div className="pointer-events-auto flex items-center gap-3 bg-black/65 backdrop-blur-md border border-white/15 rounded-xl px-5 py-2.5 shadow-lg">
          <span
            className={`text-xs sm:text-sm font-medium ${
              lastBanner.isPenalty ? 'text-rose-300' : 'text-slate-100'
            }`}
          >
            {telemetry.nearestZone.canInteract
              ? telemetry.nearestZone.label
              : lastBanner.message}
          </span>
          <button
            type="button"
            onClick={() => actionTriggerRef.current?.()}
            className="px-3.5 py-1.5 text-xs font-semibold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            [E] Servo Action
          </button>
        </div>

        {/* Right: Concise Controls Helper */}
        <div className="pointer-events-auto bg-black/50 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-300 whitespace-nowrap">
          <span>Drive: WASD / Arrows</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>Serve / Pick Up: E or Space</span>
        </div>
      </div>

      {/* ROBOT HARDWARE REPLICA MODAL (INSPECT YOUR UPLOADED ROBOT FEATURES) */}
      {showHardwareModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm p-6">
          <div className="bg-slate-900 border border-white/15 rounded-2xl max-w-xl w-full p-6 space-y-4 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold font-display text-white">
                Custom Robot Avatar Hardware Architecture
              </h2>
              <button
                type="button"
                onClick={() => setShowHardwareModal(false)}
                className="px-3 py-1 text-xs font-semibold bg-white/10 hover:bg-white/15 rounded-lg text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Your 3D avatar is modeled directly from your custom robot build photos,
              incorporating every hardware module into the real-time physics engine:
            </p>

            <div className="space-y-2.5 text-sm">
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="font-semibold text-amber-300">
                  01. Articulated Orange 3D-Printed Servo Arm & Crosshair Deck
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Mounted over the sloped grey torso deck with the black crosshair target stencil,
                  red sensor module, and blue SG90 micro-servos. Actuates automatically when picking
                  up or serving dishes ([E] or [Q]).
                </p>
              </div>

              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="font-semibold text-sky-300">
                  02. Dual L-Shaped Grey Serving Arms & Central Speaker Unit
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Features the circular black speaker cone with silver bezel, side LED strips, and
                  twin L-shaped grey cardboard/metallic arms capable of carrying two dishes
                  simultaneously with real-time centrifugal tilt physics.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="font-semibold text-emerald-300">
                  03. Front Yellow Gear-Motor Rotary Mop & 4-Wheel Chassis
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Equipped with large white-rimmed front drive wheels, yellow 5-spoke rear wheels,
                  wooden middle deck, and the front wooden mop bar with blue/white cloth bristles
                  that scrubs floor spills for bonus points.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCameraMode('inspect');
                  setShowHardwareModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Switch to 360° Inspect Camera
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

