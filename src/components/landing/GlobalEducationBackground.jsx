import React from "react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { WORLD_LAND_PATH } from "../intro/worldMapData";

/**
 * GlobalEducationBackground
 * Adaptive architectural background:
 * - Light Mode: Crisp vector continents, dot-grid editorial canvas & sky/indigo routes
 * - Dark Mode: Deep-space satellite map with glowing cyan flight trajectories
 */
export default function GlobalEducationBackground() {
  const { isLight } = useTheme();

  const dhaka = { x: 750, y: 205, label: "Dhaka", isOrigin: true };
  const london = { x: 494, y: 103, label: "London" };
  const toronto = { x: 220, y: 112, label: "Toronto" };
  const berlin = { x: 528, y: 108, label: "Berlin" };
  const tokyo = { x: 885, y: 148, label: "Tokyo" };
  const sydney = { x: 868, y: 318, label: "Sydney" };

  const routes = [
    { from: dhaka, to: london, curve: "M 750 205 Q 620 90 494 103" },
    { from: dhaka, to: toronto, curve: "M 750 205 Q 485 50 220 112" },
    { from: dhaka, to: berlin, curve: "M 750 205 Q 640 110 528 108" },
    { from: dhaka, to: tokyo, curve: "M 750 205 Q 825 145 885 148" },
    { from: dhaka, to: sydney, curve: "M 750 205 Q 830 250 868 318" },
  ];

  const nodes = [dhaka, london, toronto, berlin, tokyo, sydney];

  if (isLight) {
    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#F4F7FB]">
        {/* Crisp Editorial Ambient Washes */}
        <div className="absolute -top-32 -left-24 w-[48rem] h-[48rem] bg-sky-200/35 rounded-full blur-[130px]" />
        <div className="absolute top-1/4 -right-28 w-[42rem] h-[42rem] bg-indigo-200/25 rounded-full blur-[140px]" />
        <div className="absolute -bottom-36 left-1/4 w-[44rem] h-[36rem] bg-violet-100/40 rounded-full blur-[130px]" />

        {/* Subtle Architectural Dot Matrix */}
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: "radial-gradient(rgba(15, 23, 42, 0.065) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Clean Vector World Map + Flight Network */}
        <div className="absolute inset-0 flex items-center justify-center opacity-75 select-none">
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

            {routes.map((route, i) => (
              <g key={i}>
                <path
                  d={route.curve}
                  fill="none"
                  stroke="url(#light-route-grad)"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                  opacity="0.55"
                />
                <motion.circle
                  r="2.6"
                  fill="#2563EB"
                  initial={{ offsetDistance: "0%" }}
                  animate={{ offsetDistance: "100%" }}
                  transition={{
                    duration: 9 + i * 2,
                    repeat: Infinity,
                    ease: "linear",
                    delay: i * 1.4,
                  }}
                  style={{ offsetPath: `path("${route.curve}")` }}
                />
              </g>
            ))}

            {nodes.map((node, i) => (
              <g key={i} transform={`translate(${node.x}, ${node.y})`}>
                <circle
                  r={node.isOrigin ? "6.5" : "4"}
                  fill={node.isOrigin ? "#0284C7" : "#3B82F6"}
                  opacity="0.18"
                  className="animate-ping"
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
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="absolute top-[-5%] left-[-5%] w-[45%] h-[45%] bg-cyan-900/15 rounded-full blur-[140px]" />
      <div className="absolute top-[35%] right-[-10%] w-[40%] h-[50%] bg-blue-900/15 rounded-full blur-[160px]" />
      <div className="absolute bottom-[10%] left-[15%] w-[40%] h-[40%] bg-purple-900/12 rounded-full blur-[150px]" />

      <div className="absolute inset-0 flex items-center justify-center opacity-[0.14] mix-blend-screen select-none">
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full object-cover max-w-none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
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

          {routes.map((route, i) => (
            <g key={i}>
              <path
                d={route.curve}
                fill="none"
                stroke="url(#route-gradient)"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                opacity="0.65"
              />
              <motion.circle
                r="2.8"
                fill="#22D3EE"
                filter="url(#node-glow)"
                initial={{ offsetDistance: "0%" }}
                animate={{ offsetDistance: "100%" }}
                transition={{
                  duration: 8 + i * 2,
                  repeat: Infinity,
                  ease: "linear",
                  delay: i * 1.5,
                }}
                style={{ offsetPath: `path("${route.curve}")` }}
              />
            </g>
          ))}

          {nodes.map((node, i) => (
            <g key={i} transform={`translate(${node.x}, ${node.y})`}>
              <circle
                r={node.isOrigin ? "7" : "4.5"}
                fill={node.isOrigin ? "#22D3EE" : "#60A5FA"}
                opacity="0.3"
                className="animate-ping"
              />
              <circle
                r={node.isOrigin ? "3.5" : "2.2"}
                fill={node.isOrigin ? "#22D3EE" : "#FFFFFF"}
                filter="url(#node-glow)"
              />
              <text
                x="7"
                y="3"
                fill={node.isOrigin ? "#22D3EE" : "#94A3B8"}
                fontSize={node.isOrigin ? "9" : "7"}
                fontWeight={node.isOrigin ? "700" : "500"}
                letterSpacing="1px"
                fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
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
