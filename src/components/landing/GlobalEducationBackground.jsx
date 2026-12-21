import React from "react";
import { useTheme } from "../../context/ThemeContext";
import { WORLD_LAND_PATH } from "../intro/worldMapData";

/**
 * GlobalEducationBackground
 * Lightweight GPU-composited architectural backdrop:
 * - Uses zero heavy CSS blur-[140px] or SVG feGaussianBlur filters (replaced by fast radial-gradients)
 * - Uses CSS contain + translateZ(0) so scroll & hover never trigger background repaints
 */
const NODES = [
  { x: 750, y: 205, label: "Dhaka", isOrigin: true },
  { x: 494, y: 103, label: "London" },
  { x: 220, y: 112, label: "Toronto" },
  { x: 528, y: 108, label: "Berlin" },
  { x: 885, y: 148, label: "Tokyo" },
  { x: 868, y: 318, label: "Sydney" },
];

const ROUTES = [
  "M 750 205 Q 620 90 494 103",
  "M 750 205 Q 485 50 220 112",
  "M 750 205 Q 640 110 528 108",
  "M 750 205 Q 825 145 885 148",
  "M 750 205 Q 830 250 868 318",
];

function GlobalEducationBackground() {
  const { isLight } = useTheme();

  if (isLight) {
    return (
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#F4F7FB]"
        style={{ contain: "strict", transform: "translateZ(0)" }}
      >
        {/* Fast Radial Ambient Washes (zero Gaussian blur cost) */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(60% 45% at 12% 10%, rgba(186, 230, 253, 0.45) 0%, transparent 70%), radial-gradient(50% 45% at 88% 25%, rgba(199, 210, 254, 0.32) 0%, transparent 70%), radial-gradient(55% 40% at 45% 92%, rgba(221, 214, 254, 0.35) 0%, transparent 70%)",
          }}
        />

        {/* Crisp Architectural Dot Matrix */}
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: "radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Clean Vector World Map + Flight Network (softly faded so Hero typography stays ultra crisp) */}
        <div className="absolute inset-0 flex items-center justify-center opacity-50 select-none">
          <svg
            viewBox="0 0 1000 500"
            className="w-full h-full object-cover max-w-none"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="light-route-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#2563EB" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.6" />
              </linearGradient>
            </defs>

            <path
              d={WORLD_LAND_PATH}
              fill="#E2E8F0"
              stroke="#CBD5E1"
              strokeWidth="0.6"
              opacity="0.7"
            />

            {ROUTES.map((curve, i) => (
              <path
                key={i}
                d={curve}
                fill="none"
                stroke="url(#light-route-grad)"
                strokeWidth="1.25"
                strokeDasharray="4 4"
                opacity="0.55"
              />
            ))}

            {NODES.map((node, i) => (
              <g key={i} transform={`translate(${node.x}, ${node.y})`}>
                <circle
                  r={node.isOrigin ? "6.5" : "4"}
                  fill={node.isOrigin ? "#0284C7" : "#3B82F6"}
                  opacity="0.18"
                />
                <circle
                  r={node.isOrigin ? "3.2" : "2.2"}
                  fill={node.isOrigin ? "#0284C7" : "#2563EB"}
                />
                <text
                  x="7"
                  y="3"
                  fill={node.isOrigin ? "#0369A1" : "#64748B"}
                  fontSize={node.isOrigin ? "8.5" : "7"}
                  fontWeight={node.isOrigin ? "700" : "600"}
                  letterSpacing="0.8px"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {node.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{ contain: "strict", transform: "translateZ(0)" }}
    >
      {/* Fast Radial Ambient Washes (zero Gaussian blur cost) */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(50% 45% at 12% 12%, rgba(8, 145, 178, 0.14) 0%, transparent 70%), radial-gradient(45% 50% at 88% 45%, rgba(30, 58, 138, 0.18) 0%, transparent 70%), radial-gradient(45% 40% at 30% 85%, rgba(88, 28, 135, 0.14) 0%, transparent 70%)",
        }}
      />

      <div className="absolute inset-0 flex items-center justify-center opacity-[0.14] select-none">
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full object-cover max-w-none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="route-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.8" />
            </linearGradient>
          </defs>

          <image
            href="/realistic_satellite_world_map.jpg"
            x="0"
            y="0"
            width="1000"
            height="500"
            preserveAspectRatio="xMidYMid slice"
            opacity="0.55"
          />

          {ROUTES.map((curve, i) => (
            <path
              key={i}
              d={curve}
              fill="none"
              stroke="url(#route-gradient)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.65"
            />
          ))}

          {NODES.map((node, i) => (
            <g key={i} transform={`translate(${node.x}, ${node.y})`}>
              <circle
                r={node.isOrigin ? "7" : "4.5"}
                fill={node.isOrigin ? "#22D3EE" : "#60A5FA"}
                opacity="0.24"
              />
              <circle
                r={node.isOrigin ? "3.5" : "2.2"}
                fill={node.isOrigin ? "#22D3EE" : "#FFFFFF"}
              />
              <text
                x="7"
                y="3"
                fill={node.isOrigin ? "#22D3EE" : "#94A3B8"}
                fontSize={node.isOrigin ? "9" : "7"}
                fontWeight={node.isOrigin ? "700" : "500"}
                letterSpacing="1px"
                fontFamily="Inter, system-ui, sans-serif"
                opacity="0.85"
              >
                {node.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-40" />
    </div>
  );
}

export default React.memo(GlobalEducationBackground);
