"use client";

import { useEffect, useState } from "react";

const MODES = [
  { id: "pesawat", name: "Pesawat", color: "#00507D", path: "M45 54 C180 22 230 90 370 58 S610 26 755 65", duration: "12s" },
  { id: "krl", name: "KRL", color: "#C19B00", path: "M40 118 H180 L290 165 H500 L620 118 H760", duration: "15s" },
  { id: "mrt", name: "MRT", color: "#1681A8", path: "M45 205 H165 L265 160 H510 L625 205 H755", duration: "13s" },
  { id: "lrt", name: "LRT", color: "#7A55A3", path: "M50 254 H205 L310 220 H520 L650 260 H760", duration: "16s" },
  { id: "angkot", name: "Angkot", color: "#15803D", path: "M40 302 H170 L265 270 H520 L650 305 H760", duration: "11s" },
  { id: "transjakarta", name: "TransJakarta", color: "#D05B36", path: "M40 350 H180 L290 325 H510 L635 350 H760", duration: "14s" },
];

export function TransitMap() {
  const [motionEnabled, setMotionEnabled] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setMotionEnabled(!preference.matches);
    updateMotion();
    preference.addEventListener("change", updateMotion);
    return () => preference.removeEventListener("change", updateMotion);
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#C0C7D1] bg-white p-3 shadow-sm sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-black text-[#25364A] sm:text-base">Moda transportasi</h2>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#E7F2FF] px-2.5 py-1 text-[10px] font-bold text-[#003352] sm:text-xs">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#15803D]" aria-hidden="true" />
          Simulasi rute
        </span>
      </div>

      <div className="lapoin-grid mt-3 rounded-xl bg-[#E7F2FF] p-2 sm:p-3">
        <svg
          viewBox="0 0 800 390"
          className="h-auto w-full"
          role="img"
          aria-label="Animasi simulasi enam moda transportasi: pesawat, KRL, MRT, LRT, angkot, dan TransJakarta"
        >
          <defs>
            {MODES.map((mode) => (
              <path key={mode.id} id={`lapoin-route-${mode.id}`} d={mode.path} />
            ))}
          </defs>

          {MODES.map((mode) => (
            <g key={mode.id}>
              <path d={mode.path} fill="none" stroke={mode.color} strokeOpacity="0.22" strokeWidth="9" strokeLinecap="round" />
              <path
                d={mode.path}
                fill="none"
                stroke={mode.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="8 8"
                className={motionEnabled ? "transit-route-flow" : undefined}
              />
            </g>
          ))}

          {MODES.map((mode, index) => (
            <g key={`${mode.id}-stops`} aria-hidden="true">
              {[0.16, 0.48, 0.82].map((fraction, stopIndex) => {
                const x = 70 + stopIndex * 330 + index * 6;
                const y = 55 + index * 57 + (stopIndex === 1 ? (index % 2 ? -13 : 13) : 0);
                return (
                  <circle
                    key={fraction}
                    cx={x}
                    cy={y}
                    r="4.5"
                    fill="white"
                    stroke={mode.color}
                    strokeWidth="2"
                  />
                );
              })}
            </g>
          ))}

          {motionEnabled ? (
            <>
              <g aria-hidden="true">
                <path d="M0 -12 4 -3 15 1 15 4 4 3 4 10 8 12 8 14 0 12 -8 14 -8 12 -4 10 -4 3 -15 4 -15 1 -4 -3Z" fill="#00507D" stroke="white" strokeWidth="1.5" />
                <animateMotion dur="12s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-pesawat" /></animateMotion>
              </g>
              <g aria-hidden="true">
                <rect x="-16" y="-8" width="32" height="16" rx="4" fill="#C19B00" stroke="white" strokeWidth="2" />
                <rect x="-10" y="-5" width="7" height="5" rx="1" fill="#FFF8D6" />
                <rect x="1" y="-5" width="7" height="5" rx="1" fill="#FFF8D6" />
                <animateMotion dur="15s" begin="-4s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-krl" /></animateMotion>
              </g>
              <g aria-hidden="true">
                <rect x="-16" y="-8" width="32" height="16" rx="5" fill="#1681A8" stroke="white" strokeWidth="2" />
                <rect x="-10" y="-5" width="7" height="5" rx="1" fill="#E5F3FC" />
                <rect x="1" y="-5" width="7" height="5" rx="1" fill="#E5F3FC" />
                <animateMotion dur="13s" begin="-7s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-mrt" /></animateMotion>
              </g>
              <g aria-hidden="true">
                <rect x="-14" y="-8" width="28" height="16" rx="4" fill="#7A55A3" stroke="white" strokeWidth="2" />
                <rect x="-9" y="-5" width="6" height="5" rx="1" fill="#F2EAFE" />
                <rect x="1" y="-5" width="6" height="5" rx="1" fill="#F2EAFE" />
                <animateMotion dur="16s" begin="-9s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-lrt" /></animateMotion>
              </g>
              <g aria-hidden="true">
                <rect x="-13" y="-8" width="26" height="16" rx="6" fill="#15803D" stroke="white" strokeWidth="2" />
                <rect x="-8" y="-5" width="6" height="5" rx="1" fill="#DCFCE7" />
                <rect x="1" y="-5" width="6" height="5" rx="1" fill="#DCFCE7" />
                <animateMotion dur="11s" begin="-3s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-angkot" /></animateMotion>
              </g>
              <g aria-hidden="true">
                <rect x="-18" y="-8" width="36" height="16" rx="5" fill="#D05B36" stroke="white" strokeWidth="2" />
                <rect x="-12" y="-5" width="7" height="5" rx="1" fill="#FFE9E0" />
                <rect x="0" y="-5" width="7" height="5" rx="1" fill="#FFE9E0" />
                <rect x="10" y="-5" width="5" height="5" rx="1" fill="#FFE9E0" />
                <animateMotion dur="14s" begin="-6s" repeatCount="indefinite" rotate="auto"><mpath href="#lapoin-route-transjakarta" /></animateMotion>
              </g>
            </>
          ) : (
            <>
              <g transform="translate(165 54)" aria-hidden="true"><path d="M0 -12 4 -3 15 1 15 4 4 3 4 10 8 12 8 14 0 12 -8 14 -8 12 -4 10 -4 3 -15 4 -15 1 -4 -3Z" fill="#00507D" stroke="white" strokeWidth="1.5" /></g>
              <g transform="translate(230 118)" aria-hidden="true"><rect x="-16" y="-8" width="32" height="16" rx="4" fill="#C19B00" stroke="white" strokeWidth="2" /></g>
              <g transform="translate(420 205)" aria-hidden="true"><rect x="-16" y="-8" width="32" height="16" rx="5" fill="#1681A8" stroke="white" strokeWidth="2" /></g>
              <g transform="translate(530 254)" aria-hidden="true"><rect x="-14" y="-8" width="28" height="16" rx="4" fill="#7A55A3" stroke="white" strokeWidth="2" /></g>
              <g transform="translate(360 302)" aria-hidden="true"><rect x="-13" y="-8" width="26" height="16" rx="6" fill="#15803D" stroke="white" strokeWidth="2" /></g>
              <g transform="translate(520 350)" aria-hidden="true"><rect x="-18" y="-8" width="36" height="16" rx="5" fill="#D05B36" stroke="white" strokeWidth="2" /></g>
            </>
          )}
        </svg>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3" aria-label="Legenda moda transportasi">
        {MODES.map((mode) => (
          <li key={mode.id} className="flex items-center gap-2 text-[11px] font-semibold text-[#40474F] sm:text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: mode.color }} aria-hidden="true" />
            {mode.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
