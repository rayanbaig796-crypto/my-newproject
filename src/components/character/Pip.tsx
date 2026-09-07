"use client";

import { useState } from "react";
import { useReducedMotion } from "@/hooks/useUserState";

/**
 * PIP — the UNROT companion.
 *
 * Design intent: a small "attention lens". A rounded-square body (a screen
 * turned into a creature), one antenna that reports where attention is
 * pointed, and two eyes. Geometric enough to read at 20px, expressive enough
 * to carry state. Deliberately not a cartoon animal and not a robot.
 *
 * Colour is the one place the brand allows saturation: citron shell, pine
 * outline, cobalt pupils.
 */

export type PipExpression =
  | "calm"
  | "curious"
  | "focused"
  | "celebrating"
  | "thinking"
  | "resting"
  | "encouraging"
  | "surprised";

export interface PipProps {
  expression?: PipExpression;
  size?: number;
  className?: string;
  /** Disables the idle float (for dense lists or inline use). */
  still?: boolean;
  title?: string;
}

const EYES: Record<PipExpression, { rx: number; ry: number; dy: number; dx: number }> = {
  calm:        { rx: 3.1, ry: 3.4, dy: 0,    dx: 0 },
  curious:     { rx: 3.5, ry: 3.8, dy: -0.8, dx: 1.1 },
  focused:     { rx: 3.4, ry: 1.9, dy: 0.4,  dx: 0 },
  celebrating: { rx: 3.4, ry: 3.6, dy: -0.4, dx: 0 },
  thinking:    { rx: 3.0, ry: 3.2, dy: -0.6, dx: -1.2 },
  resting:     { rx: 3.2, ry: 0.9, dy: 1.0,  dx: 0 },
  encouraging: { rx: 3.3, ry: 3.5, dy: 0,    dx: 0 },
  surprised:   { rx: 4.0, ry: 4.3, dy: -0.3, dx: 0 },
};

const MOUTH: Record<PipExpression, string> = {
  calm: "M27 40.5 q5 3 10 0",
  curious: "M27.5 40 q5 4.5 9.5 -0.5",
  focused: "M28 41 h8",
  celebrating: "M26 39.5 q6 6.5 12 0 q-6 2.5 -12 0",
  thinking: "M27 41 q4 1.5 8 -1",
  resting: "M29 41 q3 2 6 0",
  encouraging: "M26.5 39.8 q5.75 5 11.5 0",
  surprised: "M32 41 m-3 0 a3 3.4 0 1 0 6 0 a3 3.4 0 1 0 -6 0",
};

const ANTENNA: Record<PipExpression, { x: number; y: number; r: number }> = {
  calm:        { x: 32, y: 8.5, r: 3.2 },
  curious:     { x: 38, y: 8,   r: 3.6 },
  focused:     { x: 32, y: 7,   r: 2.7 },
  celebrating: { x: 32, y: 5.5, r: 4.1 },
  thinking:    { x: 26, y: 8,   r: 3.2 },
  resting:     { x: 28, y: 12,  r: 2.9 },
  encouraging: { x: 35, y: 7.5, r: 3.4 },
  surprised:   { x: 32, y: 4.5, r: 4.3 },
};

export function Pip({
  expression = "calm",
  size = 96,
  className = "",
  still = false,
  title,
}: PipProps) {
  const eyes = EYES[expression];
  const antenna = ANTENNA[expression];
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();

  const animate = !still && !reduced;
  const gaze = hovered && !reduced ? 1.3 : 0;

  return (
    <span
      className={`inline-block ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ lineHeight: 0 }}
      data-pip={expression}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role={title ? "img" : "presentation"}
        aria-label={title}
        aria-hidden={title ? undefined : true}
        style={{
          animation: animate ? "breathe 5.2s cubic-bezier(0.22,0.61,0.36,1) infinite" : undefined,
          overflow: "visible",
        }}
      >
        {/* antenna */}
        <path
          d={`M32 22 C32 16, ${antenna.x} 16, ${antenna.x} ${antenna.y + antenna.r}`}
          fill="none"
          stroke="#1C473A"
          strokeWidth="2.2"
          strokeLinecap="round"
          style={{ transition: "d 320ms cubic-bezier(0.22,0.61,0.36,1)" }}
        />
        <circle
          cx={antenna.x}
          cy={antenna.y}
          r={antenna.r}
          fill={expression === "resting" ? "#9FB3AC" : "#C9E265"}
          stroke="#1C473A"
          strokeWidth="2"
          style={{ transition: "all 320ms cubic-bezier(0.22,0.61,0.36,1)" }}
        />

        {/* body */}
        <rect
          x="12"
          y="21"
          width="40"
          height="34"
          rx="12"
          fill="#C9E265"
          stroke="#1C473A"
          strokeWidth="2.4"
        />
        {/* inner face plate — the "screen" reference */}
        <rect x="17" y="26" width="30" height="24" rx="8.5" fill="#F3F8DE" opacity="0.85" />

        {/* eyes */}
        <g
          style={{
            transform: `translate(${eyes.dx + gaze}px, ${eyes.dy}px)`,
            transition: "transform 260ms cubic-bezier(0.22,0.61,0.36,1)",
          }}
        >
          <g style={{ animation: animate && expression !== "resting" ? "blink 6.4s steps(1,end) infinite" : undefined, transformOrigin: "26px 35px" }}>
            <ellipse cx="26" cy="35" rx={eyes.rx} ry={eyes.ry} fill="#1F3FD8" style={{ transition: "rx 220ms, ry 220ms" }} />
          </g>
          <g style={{ animation: animate && expression !== "resting" ? "blink 6.4s steps(1,end) infinite" : undefined, transformOrigin: "38px 35px" }}>
            <ellipse cx="38" cy="35" rx={eyes.rx} ry={eyes.ry} fill="#1F3FD8" style={{ transition: "rx 220ms, ry 220ms" }} />
          </g>
        </g>

        {/* mouth */}
        <path
          d={MOUTH[expression]}
          fill={expression === "celebrating" ? "#1C473A" : "none"}
          stroke="#1C473A"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ transition: "d 260ms cubic-bezier(0.22,0.61,0.36,1)" }}
        />

        {/* feet */}
        <path d="M22 55 v3.5" stroke="#1C473A" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M42 55 v3.5" stroke="#1C473A" strokeWidth="2.4" strokeLinecap="round" />

        {/* state ornaments */}
        {expression === "thinking" && (
          <g>
            <circle cx="50" cy="18" r="1.8" fill="#1C473A" opacity="0.35">
              {animate && <animate attributeName="opacity" values="0.15;0.6;0.15" dur="1.4s" repeatCount="indefinite" />}
            </circle>
            <circle cx="55" cy="13" r="2.4" fill="#1C473A" opacity="0.28">
              {animate && <animate attributeName="opacity" values="0.1;0.5;0.1" dur="1.4s" begin="0.35s" repeatCount="indefinite" />}
            </circle>
          </g>
        )}
        {expression === "celebrating" && (
          <g stroke="#1F3FD8" strokeWidth="2.2" strokeLinecap="round">
            <path d="M8 26 l-4 -3" />
            <path d="M56 26 l4 -3" />
            <path d="M9 38 l-4.5 1" />
            <path d="M55 38 l4.5 1" />
          </g>
        )}
        {expression === "resting" && (
          <g fill="none" stroke="#1C473A" strokeWidth="1.8" strokeLinecap="round" opacity="0.55">
            <path d="M50 20 h5 l-5 5 h5" />
          </g>
        )}
      </svg>
    </span>
  );
}
