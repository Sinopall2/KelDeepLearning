"use client";

import type { PortalModa } from "@/lib/public-ticket";
import type { Kategori } from "@/types/ticket";

export type RouteKey = "all" | PortalModa;

interface Route {
  key: PortalModa;
  path: string;
  halo: string;
  stroke: string;
  haloWidth: number;
  width: number;
  dash: string;
  vehicle: { label: string; fill: string; text: string; outline: string; dur: string };
}

/** Geometri jalur diadaptasi dari desain Stitch (viewBox 820×290). */
const ROUTES: Route[] = [
  {
    key: "BUS",
    path: "M 60 75 L 260 75 L 410 150 L 760 150",
    halo: "#CDE5FF",
    stroke: "#00507D",
    haloWidth: 12,
    width: 4,
    dash: "10 8",
    vehicle: { label: "BUS", fill: "#00507D", text: "#FFFFFF", outline: "#FFFFFF", dur: "14s" },
  },
  {
    key: "KERETA",
    path: "M 80 230 L 290 230 L 410 150 L 620 70 L 760 70",
    halo: "#FFF1B9",
    stroke: "#C4AB01",
    haloWidth: 12,
    width: 4,
    dash: "12 8",
    vehicle: { label: "KRL", fill: "#FCDF46", text: "#393000", outline: "#393000", dur: "13s" },
  },
  {
    key: "ANGKOT",
    path: "M 260 75 L 290 230 L 580 230 L 740 230",
    halo: "#DCFCE7",
    stroke: "#15803D",
    haloWidth: 10,
    width: 3.5,
    dash: "8 8",
    vehicle: { label: "ANGKOT", fill: "#15803D", text: "#FFFFFF", outline: "#FFFFFF", dur: "12s" },
  },
];

export interface Station {
  id: string;
  nama: string;
  x: number;
  y: number;
  r: number;
  ring: string;
  fill: string;
  labelY: number;
  kategori: Kategori;
  info: string;
}

/** Titik ilustrasi; klik menyaring feed laporan ke kategori terkait. */
export const STATIONS: Station[] = [
  {
    id: "halte",
    nama: "Halte bus",
    x: 260,
    y: 75,
    r: 12,
    ring: "#00507D",
    fill: "#FFFFFF",
    labelY: 52,
    kategori: "KETEPATAN_WAKTU",
    info: "Halte bus: keluhan keterlambatan dan jadwal armada.",
  },
  {
    id: "stasiun-transit",
    nama: "Stasiun transit",
    x: 410,
    y: 150,
    r: 16,
    ring: "#00507D",
    fill: "#FCDF46",
    labelY: 184,
    kategori: "FASILITAS",
    info: "Stasiun transit: keluhan fasilitas seperti eskalator, toilet, dan papan informasi.",
  },
  {
    id: "terminal",
    nama: "Terminal angkot",
    x: 580,
    y: 230,
    r: 12,
    ring: "#15803D",
    fill: "#FFFFFF",
    labelY: 260,
    kategori: "KENYAMANAN",
    info: "Terminal angkot: keluhan kenyamanan seperti kepadatan dan ventilasi.",
  },
  {
    id: "stasiun-kota",
    nama: "Stasiun kota",
    x: 620,
    y: 70,
    r: 12,
    ring: "#C4AB01",
    fill: "#FFFFFF",
    labelY: 48,
    kategori: "PELAYANAN_PETUGAS",
    info: "Stasiun kota: keluhan pelayanan petugas loket dan peron.",
  },
];

export function TransitMap({
  activeRoute,
  animate,
  activeStation,
  onStation,
}: {
  activeRoute: RouteKey;
  animate: boolean;
  activeStation: string | null;
  onStation: (station: Station) => void;
}) {
  return (
    <svg
      viewBox="0 0 820 290"
      className="h-auto w-full"
      role="img"
      aria-label="Ilustrasi animasi jalur bus, KRL, dan angkot"
    >
      {[75, 150, 225].map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="820" y2={y} stroke="#DCE8F5" strokeWidth="1" />
      ))}
      {[200, 410, 620].map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="290" stroke="#DCE8F5" strokeWidth="1" />
      ))}

      {ROUTES.map((route) => {
        const dimmed = activeRoute !== "all" && activeRoute !== route.key;
        return (
          <g
            key={route.key}
            className="transition-opacity duration-200 ease-standard"
            style={{ opacity: dimmed ? 0.25 : 1 }}
          >
            <path
              d={route.path}
              fill="none"
              stroke={route.halo}
              strokeWidth={route.haloWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              id={`jalur-${route.key}`}
              d={route.path}
              fill="none"
              stroke={route.stroke}
              strokeWidth={route.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={route.dash}
              className={animate ? "animate-dash-flow" : undefined}
            />
          </g>
        );
      })}

      {STATIONS.map((station) => {
        const active = activeStation === station.id;
        return (
          <g
            key={station.id}
            role="button"
            tabIndex={0}
            aria-label={`${station.nama}: saring laporan`}
            aria-pressed={active}
            className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-[6]"
            onClick={() => onStation(station)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onStation(station);
              }
            }}
          >
            {active ? (
              <circle
                cx={station.x}
                cy={station.y}
                r={station.r + 8}
                fill="none"
                stroke={station.ring}
                strokeOpacity="0.35"
                strokeWidth="3"
                className={animate ? "animate-pulse-soft" : undefined}
              />
            ) : null}
            <circle
              cx={station.x}
              cy={station.y}
              r={station.r}
              fill={station.fill}
              stroke={station.ring}
              strokeWidth="4"
            />
            <text
              x={station.x}
              y={station.labelY}
              textAnchor="middle"
              fill="#161C20"
              fontSize="12"
              fontWeight="700"
              style={{ fontFamily: "var(--font-instrument-sans)" }}
            >
              {station.nama}
            </text>
          </g>
        );
      })}

      {ROUTES.map((route) => {
        const dimmed = activeRoute !== "all" && activeRoute !== route.key;
        const width = route.vehicle.label.length > 3 ? 62 : 46;
        return (
          <g
            key={`kendaraan-${route.key}`}
            aria-hidden="true"
            className="transition-opacity duration-200 ease-standard"
            style={{ opacity: dimmed ? 0.3 : 1 }}
          >
            <g>
              <rect
                x={-width / 2}
                y={-12}
                width={width}
                height={24}
                rx={12}
                fill={route.vehicle.fill}
                stroke={route.vehicle.outline}
                strokeWidth="2"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill={route.vehicle.text}
                fontSize="10"
                fontWeight="700"
                style={{ fontFamily: "var(--font-spline-sans-mono)" }}
              >
                {route.vehicle.label}
              </text>
              {animate ? (
                <animateMotion
                  dur={route.vehicle.dur}
                  repeatCount="indefinite"
                  keyPoints="0;1;0"
                  keyTimes="0;0.5;1"
                  calcMode="spline"
                  keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                >
                  <mpath href={`#jalur-${route.key}`} />
                </animateMotion>
              ) : (
                <animateMotion dur="1s" fill="freeze" keyPoints="0.45;0.45" keyTimes="0;1" calcMode="linear">
                  <mpath href={`#jalur-${route.key}`} />
                </animateMotion>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
