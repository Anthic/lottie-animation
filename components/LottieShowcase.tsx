"use client";

import React, { useState, useRef, useEffect } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";

interface FlagItem {
  id: string;
  name: string;
  url: string;
  isCustom?: boolean;
}

export default function LottieShowcase() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [currentFrameFloat, setCurrentFrameFloat] = useState(0);
  const [totalFrames, setTotalFrames] = useState(0);
  const [speed, setSpeed] = useState(0.45);
  const [loop, setLoop] = useState(true);
  const animationSrc = "/lottie-file/Andrey_Kicker_2.lottie";

  // Flag List Queue State (Default + Custom uploaded)
  const [flags, setFlags] = useState<FlagItem[]>([
    { id: "argentina", name: "Argentina", url: "/flag/Flag_of_Argentina.svg.webp" },
    { id: "norway", name: "Norway", url: "/flag/Flag_of_Norway.svg.webp" },
    { id: "england", name: "England", url: "/flag/Flag_of_England.svg.webp" },
    { id: "france", name: "France", url: "/flag/Flag_of_France.svg.webp" },
    { id: "switzerland", name: "Switzerland", url: "/flag/Flag_of_Switzerland.svg.webp" },
    { id: "italy", name: "Italy", url: "/flag/Flag_of_Italy.svg.webp" },
  ]);

  // Kicking Mode State: "auto" (looping) or "manual" (trigger-on-demand)
  const [kickMode, setKickMode] = useState<"auto" | "manual">("auto");

  // Kicking Scene Configurations
  const [kickFrame, setKickFrame] = useState(7);
  const [contactX, setContactX] = useState(63);
  const [contactY, setContactY] = useState(51);
  const [flagIndex, setFlagIndex] = useState(0);
  const [showImpactEffect, setShowImpactEffect] = useState(true);
  const [showTargetCrosshair, setShowTargetCrosshair] = useState(false);
  const [kickArcPower, setKickArcPower] = useState(15); 
  const [startOffset, setStartOffset] = useState(180); // percentage X where flag starts (off-screen)
  const [flagWidth, setFlagWidth] = useState(180); // in pixels

  // Settings Panel State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const dotLottieRef = useRef<any>(null);
  const lastFrameRef = useRef(0);
  const flagIndexRef = useRef(0);
  const kickFrameRef = useRef(7);
  const kickModeRef = useRef("auto");
  const flagsRef = useRef<FlagItem[]>(flags);

  // Sync references to avoid closure stales in requestAnimationFrame
  useEffect(() => {
    kickFrameRef.current = kickFrame;
  }, [kickFrame]);

  useEffect(() => {
    kickModeRef.current = kickMode;
    if (dotLottieRef.current) {
      // In manual mode, we disable native looping so it stops at the end of the kick
      dotLottieRef.current.setLoop(kickMode === "auto" ? loop : false);
      if (kickMode === "manual") {
        dotLottieRef.current.pause();
        dotLottieRef.current.setFrame(0);
        setCurrentFrame(0);
        setCurrentFrameFloat(0);
        lastFrameRef.current = 0;
      }
    }
  }, [kickMode, loop]);

  useEffect(() => {
    flagsRef.current = flags;
  }, [flags]);

  // Sync speed and loop on player instance
  useEffect(() => {
    if (dotLottieRef.current) {
      dotLottieRef.current.setSpeed(speed);
    }
  }, [speed]);

  // Auto-clamp kickFrame if totalFrames changes
  useEffect(() => {
    if (totalFrames > 0 && kickFrame >= totalFrames) {
      setKickFrame(totalFrames - 1);
    }
  }, [totalFrames, kickFrame]);

  // Listen to keyboard Spacebar key to trigger manual kick
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && kickMode === "manual") {
        e.preventDefault();
        triggerManualKick();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [kickMode]);

  // High-performance requestAnimationFrame loop to capture continuous playhead values
  useEffect(() => {
    let animId: number;

    const tick = () => {
      if (dotLottieRef.current) {
        const frameFloat = dotLottieRef.current.currentFrame;
        const total = dotLottieRef.current.totalFrames || 15;

        setCurrentFrameFloat(frameFloat);
        setCurrentFrame(Math.round(frameFloat));

        const prevFrame = lastFrameRef.current;
        lastFrameRef.current = frameFloat;

        // Auto Cycle Loop Reset:
        if (kickModeRef.current === "auto") {
          if (frameFloat < prevFrame && (prevFrame - frameFloat) > 5) {
            const nextIndex = (flagIndexRef.current + 1) % flagsRef.current.length;
            flagIndexRef.current = nextIndex;
            setFlagIndex(nextIndex);
          }
        } else {
          // Manual Mode Completion Detection:
          // Once the playhead hits the final frame, pause at 0 and load the next flag
          if (prevFrame < total - 1 && frameFloat >= total - 0.5) {
            dotLottieRef.current.pause();
            dotLottieRef.current.setFrame(0);
            setCurrentFrame(0);
            setCurrentFrameFloat(0);
            lastFrameRef.current = 0;
            setIsPlaying(false);

            const nextIndex = (flagIndexRef.current + 1) % flagsRef.current.length;
            flagIndexRef.current = nextIndex;
            setFlagIndex(nextIndex);
          }
        }
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [totalFrames]);

  const handleDotLottieRef = (dotLottie: any) => {
    if (!dotLottie) return;
    dotLottieRef.current = dotLottie;

    // Initialize state
    setIsPlaying(dotLottie.isPlaying);
    setLoop(dotLottie.loop);
    setSpeed(dotLottie.speed);
    if (dotLottie.totalFrames) {
      setTotalFrames(dotLottie.totalFrames);
    }

    // Attach play/pause/stop listeners
    dotLottie.addEventListener("play", () => setIsPlaying(true));
    dotLottie.addEventListener("pause", () => setIsPlaying(false));
    dotLottie.addEventListener("stop", () => {
      setIsPlaying(false);
      setCurrentFrame(0);
      setCurrentFrameFloat(0);
      lastFrameRef.current = 0;
      flagIndexRef.current = 0;
      setFlagIndex(0);
    });

    dotLottie.addEventListener("load", () => {
      setTotalFrames(dotLottie.totalFrames);
    });
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!dotLottieRef.current) return;
    const targetFrame = parseInt(e.target.value, 10);
    setCurrentFrame(targetFrame);
    setCurrentFrameFloat(targetFrame);
    dotLottieRef.current.setFrame(targetFrame);
    lastFrameRef.current = targetFrame;
  };

  // Trigger manual kick sequence
  const triggerManualKick = () => {
    if (!dotLottieRef.current) return;
    dotLottieRef.current.setFrame(0);
    setCurrentFrame(0);
    setCurrentFrameFloat(0);
    lastFrameRef.current = 0;
    dotLottieRef.current.play();
    setIsPlaying(true);
  };

  // Handle custom flag upload
  const handleCustomFlagUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFlags = Array.from(files).map((file) => {
      const url = URL.createObjectURL(file);
      return {
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: file.name.split(".")[0],
        url: url,
        isCustom: true,
      };
    });

    setFlags((prev) => [...prev, ...newFlags]);
  };

  // Handle removing a custom flag
  const handleRemoveFlag = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFlags((prev) => {
      const filtered = prev.filter((f) => f.id !== id);
      if (flagIndex >= filtered.length) {
        setFlagIndex(0);
        flagIndexRef.current = 0;
      }
      return filtered;
    });
  };

  // Trajectory interpolation
  const getFlagTransform = (): React.CSSProperties => {
    if (totalFrames === 0 || flags.length === 0) return { display: "none" };

    const isApproach = currentFrameFloat < kickFrame;

    if (isApproach) {
      // Approach phase: moves left from right edge (startOffset%) to foot contact point (contactX%)
      const progress = currentFrameFloat / kickFrame;
      const x = startOffset - (startOffset - contactX) * progress;
      const y = contactY;

      return {
        left: `${x}%`,
        top: `${y}%`,
        transform: "translate(-50%, -50%) rotate(0deg)",
        opacity: 1,
        transition: "none",
        width: `${flagWidth}px`,
      };
    } else {
      // Falling phase: flag is kicked, flies slightly back to the right and drops off-screen
      const fallFramesCount = totalFrames - 1 - kickFrame;
      const fallProgress = fallFramesCount > 0 ? (currentFrameFloat - kickFrame) / fallFramesCount : 1;

      // Parabolic equation
      const heightOffset = Math.sin(fallProgress * Math.PI) * kickArcPower;
      const x = contactX + (startOffset - 20 - contactX) * fallProgress; // flies back rightwards
      const y = contactY + (120 - contactY) * fallProgress - heightOffset; // falling downwards
      const rotate = fallProgress * 360; // spins
      const opacity = fallProgress > 0.85 ? (1 - fallProgress) * 6.6 : 1; // fades out at the end

      return {
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
        opacity: opacity,
        transition: "none",
        width: `${flagWidth}px`,
      };
    }
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-white flex items-center justify-center relative select-none">
      {/* Background Styling Effect */}
      <style jsx global>{`
        input[type="range"]::-webkit-slider-thumb {
          border: 2px solid #a78bfa;
          background: #ffffff;
          box-shadow: 0 0 10px rgba(167, 139, 250, 0.5);
        }
      `}</style>

      {/* Floating Gear Settings Toggle */}
      <button
        onClick={() => setIsSettingsOpen(!isSettingsOpen)}
        className="absolute top-6 right-6 p-3 bg-zinc-100/80 hover:bg-zinc-200/80 backdrop-blur-md rounded-full border border-zinc-200/80 text-zinc-500 hover:text-zinc-800 transition-all z-50 opacity-20 hover:opacity-100 duration-350 cursor-pointer shadow-md"
        title="Open Settings"
      >
        <svg className="w-6 h-6 animate-[spin_8s_linear_infinite]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      {/* Fullscreen Animation Canvas Container */}
      <div className="relative w-full h-full max-w-[90vh] max-h-[90vh] aspect-square flex items-center justify-center">
        {/* Lottie Player */}
        <DotLottieReact
          key={animationSrc}
          src={animationSrc}
          loop={loop}
          autoplay={kickMode === "auto"}
          speed={speed}
          dotLottieRefCallback={handleDotLottieRef}
          className="w-full h-full object-contain pointer-events-none"
        />

        {/* Dynamic Fullscreen Flag Overlay */}
        {totalFrames > 0 && flags.length > 0 && (
          <div
            className="absolute pointer-events-none z-10"
            style={getFlagTransform()}
          >
            <img
              src={flags[flagIndex].url}
              alt={`${flags[flagIndex].name} flag`}
              className="w-full h-auto rounded-lg border border-white/10 shadow-2xl shadow-black/80 object-cover"
            />
          </div>
        )}

        {/* Red Contact Impact Effect */}
        {showImpactEffect && currentFrame === kickFrame && (
          <>
            <div
              className="absolute w-28 h-28 bg-red-500/35 border-2 border-red-500 rounded-full animate-ping pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20"
              style={{ left: `${contactX}%`, top: `${contactY}%` }}
            />
            <div
              className="absolute w-10 h-10 bg-red-650 rounded-full blur-xs pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20 scale-125 animate-pulse"
              style={{ left: `${contactX}%`, top: `${contactY}%` }}
            />
          </>
        )}

        {/* Visual Target Crosshair */}
        {showTargetCrosshair && (
          <div
            className="absolute w-8 h-8 border-2 border-dashed border-violet-400 rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
            style={{ left: `${contactX}%`, top: `${contactY}%` }}
          >
            <div className="w-1.5 h-1.5 bg-violet-400 rounded-full"></div>
          </div>
        )}
      </div>

      {/* Big Interactive Kick Trigger Button (Manual Mode) */}
      {kickMode === "manual" && (
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2">
          <button
            onClick={triggerManualKick}
            className="px-10 py-5 bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 text-white text-xl font-black tracking-widest rounded-full shadow-2xl hover:shadow-violet-600/35 transition-all duration-300 scale-100 hover:scale-105 active:scale-95 cursor-pointer uppercase border border-white/20 select-none"
          >
            KICK!
          </button>
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest bg-zinc-100/90 px-3 py-1 rounded-full border border-zinc-200 shadow-sm">
            Press Spacebar
          </span>
        </div>
      )}

      {/* Floating Settings Panel */}
      {isSettingsOpen && (
        <div className="fixed top-20 right-6 w-80 p-5 bg-zinc-900/90 backdrop-blur-md rounded-2xl border border-zinc-800 shadow-2xl z-50 flex flex-col gap-4 text-zinc-200 animate-[fadeIn_0.2s_ease-out] max-h-[80vh] overflow-y-auto scrollbar-thin">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
            <h2 className="text-sm font-bold tracking-wider uppercase text-violet-400">
              Kicker Controls
            </h2>
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="text-zinc-500 hover:text-zinc-300 transition-colors text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Kicking Mode Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-zinc-400 font-semibold">Kicking Mode</span>
            <div className="grid grid-cols-2 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
              <button
                onClick={() => setKickMode("auto")}
                className={`py-1 text-xs font-bold rounded transition-all ${
                  kickMode === "auto"
                    ? "bg-violet-600 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Auto Loop
              </button>
              <button
                onClick={() => setKickMode("manual")}
                className={`py-1 text-xs font-bold rounded transition-all ${
                  kickMode === "manual"
                    ? "bg-violet-600 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Trigger Kick
              </button>
            </div>
          </div>

          {/* Timeline Scrubber */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-zinc-400">Timeline</span>
              <span>Frame {currentFrame}/{totalFrames}</span>
            </div>
            <input
              type="range"
              min="0"
              max={totalFrames ? totalFrames - 1 : 14}
              value={currentFrame}
              onChange={handleScrub}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Kick Frame Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Kick Impact Frame</span>
              <span className="text-violet-400 font-mono">{kickFrame}</span>
            </div>
            <input
              type="range"
              min="0"
              max={totalFrames ? totalFrames - 1 : 14}
              value={kickFrame}
              onChange={(e) => setKickFrame(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Contact Coordinate X */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Contact Point X</span>
              <span className="text-violet-400 font-mono">{contactX}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={contactX}
              onChange={(e) => setContactX(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Contact Coordinate Y */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Contact Point Y</span>
              <span className="text-violet-400 font-mono">{contactY}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={contactY}
              onChange={(e) => setContactY(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Flag Size Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Flag Width</span>
              <span className="text-violet-400 font-mono">{flagWidth}px</span>
            </div>
            <input
              type="range"
              min="80"
              max="350"
              value={flagWidth}
              onChange={(e) => setFlagWidth(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Start Offset Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Approach Start Distance</span>
              <span className="text-violet-400 font-mono">{startOffset}%</span>
            </div>
            <input
              type="range"
              min="100"
              max="300"
              value={startOffset}
              onChange={(e) => setStartOffset(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Launch Power Arc */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Launch Arc Power</span>
              <span className="text-violet-400 font-mono">{kickArcPower}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              value={kickArcPower}
              onChange={(e) => setKickArcPower(parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />
          </div>

          {/* Flag Sequence Queue */}
          <div className="flex flex-col gap-2.5 pt-2 border-t border-zinc-850">
            <div className="flex justify-between items-center">
              <span className="text-xs text-zinc-400 font-semibold">Flag Queue</span>
              <span className="text-[10px] text-zinc-500 font-mono">Active: #{flagIndex + 1}</span>
            </div>

            {/* Custom Flag Upload Trigger */}
            <label className="flex items-center justify-center border border-dashed border-zinc-700 bg-zinc-950/50 hover:bg-zinc-900 hover:border-violet-500 rounded-lg p-2.5 cursor-pointer text-[11px] text-zinc-400 gap-1.5 transition-all">
              <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Upload Custom Flags
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleCustomFlagUpload}
                className="hidden"
              />
            </label>

            {/* Flags Grid List */}
            {flags.length > 0 ? (
              <div className="grid grid-cols-4 gap-2 max-h-[140px] overflow-y-auto pr-1">
                {flags.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setFlagIndex(idx);
                      flagIndexRef.current = idx;
                    }}
                    className={`flex flex-col items-center justify-center p-1.5 rounded-lg border cursor-pointer transition-all duration-300 relative group/item ${
                      flagIndex === idx
                        ? "bg-violet-600/10 border-violet-500 shadow-md shadow-violet-500/10 scale-105"
                        : "bg-zinc-950/40 border-zinc-850 hover:border-zinc-750"
                    }`}
                  >
                    {/* Delete button for custom flags */}
                    {item.isCustom && (
                      <button
                        onClick={(e) => handleRemoveFlag(item.id, e)}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-red-650 hover:bg-red-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold z-30 transition-all shadow-md cursor-pointer opacity-0 group-hover/item:opacity-100"
                        title="Remove Flag"
                      >
                        &times;
                      </button>
                    )}
                    <div className="w-10 h-7 flex items-center justify-center overflow-hidden scale-75">
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-auto rounded-sm object-cover"
                      />
                    </div>
                    <span className="text-[9px] uppercase font-bold text-zinc-500 mt-1 truncate w-full text-center">
                      {item.name.substring(0, 5)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-zinc-500 italic text-center py-2">
                Queue is empty. Upload some flags!
              </p>
            )}
          </div>

          {/* Auxiliary Options */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-zinc-850">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-400 select-none">
              <input
                type="checkbox"
                checked={showImpactEffect}
                onChange={(e) => setShowImpactEffect(e.target.checked)}
                className="rounded border-zinc-850 text-violet-600 bg-zinc-950 focus:ring-violet-500 w-4 h-4"
              />
              Red Circle
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-400 select-none">
              <input
                type="checkbox"
                checked={showTargetCrosshair}
                onChange={(e) => setShowTargetCrosshair(e.target.checked)}
                className="rounded border-zinc-850 text-violet-600 bg-zinc-950 focus:ring-violet-500 w-4 h-4"
              />
              Foot Target
            </label>
          </div>

          {/* Speed slider & Slow-mo Presets */}
          <div className="flex flex-col gap-2 pt-2 border-t border-zinc-850">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400 font-semibold">Speed Control</span>
              <span className="text-violet-400 font-mono">{speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-violet-500 border border-zinc-800"
            />

            <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-1">
              <span>Slower</span>
              <div className="flex gap-1.5">
                {[0.25, 0.45, 1.0].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`px-1.5 py-0.5 rounded transition-all ${
                      speed === s
                        ? "bg-zinc-800 text-violet-400 font-semibold"
                        : "bg-zinc-950 hover:bg-zinc-900"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
              <span>Faster</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
