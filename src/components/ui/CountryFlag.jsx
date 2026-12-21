import { Globe2 } from "lucide-react";
import { normalizeCountryCode } from "../../utils/countryFlag";

function UnionJackPrimitives() {
  return (
    <>
      <rect width="30" height="20" fill="#012169" />
      <line x1="0" y1="0" x2="30" y2="20" stroke="#FFFFFF" strokeWidth="4.2" />
      <line x1="30" y1="0" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="4.2" />
      <line x1="0" y1="0" x2="30" y2="20" stroke="#C8102E" strokeWidth="2.1" />
      <line x1="30" y1="0" x2="0" y2="20" stroke="#C8102E" strokeWidth="2.1" />
      <rect x="12" y="0" width="6" height="20" fill="#FFFFFF" />
      <rect x="0" y="7" width="30" height="6" fill="#FFFFFF" />
      <rect x="13.2" y="0" width="3.6" height="20" fill="#C8102E" />
      <rect x="0" y="8.2" width="30" height="3.6" fill="#C8102E" />
    </>
  );
}

function renderFlagSvg(iso) {
  switch (iso) {
    case "US":
      return (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
            <rect
              key={i}
              x="0"
              y={(i * 20) / 13}
              width="30"
              height={20 / 13 + 0.1}
              fill={i % 2 === 0 ? "#B22234" : "#FFFFFF"}
            />
          ))}
          <rect x="0" y="0" width="13.5" height={(7 * 20) / 13} fill="#3C3B6E" />
          {[
            [2.6, 2.2], [5.4, 2.2], [8.2, 2.2], [11.0, 2.2],
            [4.0, 4.3], [6.8, 4.3], [9.6, 4.3],
            [2.6, 6.4], [5.4, 6.4], [8.2, 6.4], [11.0, 6.4],
            [4.0, 8.5], [6.8, 8.5], [9.6, 8.5],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="0.7" fill="#FFFFFF" />
          ))}
        </>
      );

    case "GB":
      return <UnionJackPrimitives />;

    case "CA":
      return (
        <>
          <rect x="0" y="0" width="7.5" height="20" fill="#D80621" />
          <rect x="7.5" y="0" width="15" height="20" fill="#FFFFFF" />
          <rect x="22.5" y="0" width="7.5" height="20" fill="#D80621" />
          <path
            d="M15 3.6 L16.1 6.7 L17.9 5.9 L17.3 8.1 L19.8 8.4 L18.9 9.8 L20.8 10.9 L19.3 11.9 L19.7 13.4 L17.0 13.0 L15.5 14.6 L15.4 16.9 L14.6 16.9 L14.5 14.6 L13.0 13.0 L10.3 13.4 L10.7 11.9 L9.2 10.9 L11.1 9.8 L10.2 8.4 L12.7 8.1 L12.1 5.9 L13.9 6.7 Z"
            fill="#D80621"
          />
        </>
      );

    case "AU":
      return (
        <>
          <rect width="30" height="20" fill="#00008B" />
          <svg x="0" y="0" width="15" height="10" viewBox="0 0 30 20">
            <UnionJackPrimitives />
          </svg>
          <circle cx="7.5" cy="14.8" r="1.7" fill="#FFFFFF" />
          <circle cx="22.5" cy="4.2" r="0.95" fill="#FFFFFF" />
          <circle cx="26.2" cy="8.2" r="0.95" fill="#FFFFFF" />
          <circle cx="19.3" cy="9.2" r="0.95" fill="#FFFFFF" />
          <circle cx="22.5" cy="15.4" r="1.15" fill="#FFFFFF" />
          <circle cx="24.8" cy="11.6" r="0.65" fill="#FFFFFF" />
        </>
      );

    case "NZ":
      return (
        <>
          <rect width="30" height="20" fill="#00247D" />
          <svg x="0" y="0" width="15" height="10" viewBox="0 0 30 20">
            <UnionJackPrimitives />
          </svg>
          {[
            [22.5, 4.2, 1.3],
            [26.2, 8.2, 1.15],
            [19.4, 9.0, 1.15],
            [22.5, 15.5, 1.4],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" />
              <circle cx={cx} cy={cy} r={r * 0.65} fill="#CC142B" />
            </g>
          ))}
        </>
      );

    case "DE":
      return (
        <>
          <rect x="0" y="0" width="30" height="6.7" fill="#111111" />
          <rect x="0" y="6.65" width="30" height="6.7" fill="#DD0000" />
          <rect x="0" y="13.3" width="30" height="6.7" fill="#FFCE00" />
        </>
      );

    case "FR":
      return (
        <>
          <rect x="0" y="0" width="10" height="20" fill="#002395" />
          <rect x="10" y="0" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" y="0" width="10" height="20" fill="#ED2939" />
        </>
      );

    case "NL":
      return (
        <>
          <rect x="0" y="0" width="30" height="6.7" fill="#AE1C28" />
          <rect x="0" y="6.65" width="30" height="6.7" fill="#FFFFFF" />
          <rect x="0" y="13.3" width="30" height="6.7" fill="#21468B" />
        </>
      );

    case "IE":
      return (
        <>
          <rect x="0" y="0" width="10" height="20" fill="#169B62" />
          <rect x="10" y="0" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" y="0" width="10" height="20" fill="#FF883E" />
        </>
      );

    case "SE":
      return (
        <>
          <rect width="30" height="20" fill="#006AA7" />
          <rect x="8.5" y="0" width="4" height="20" fill="#FECC00" />
          <rect x="0" y="8" width="30" height="4" fill="#FECC00" />
        </>
      );

    case "FI":
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect x="8" y="0" width="4.8" height="20" fill="#003580" />
          <rect x="0" y="7.6" width="30" height="4.8" fill="#003580" />
        </>
      );

    case "NO":
      return (
        <>
          <rect width="30" height="20" fill="#BA0C2F" />
          <rect x="8" y="0" width="5" height="20" fill="#FFFFFF" />
          <rect x="0" y="7.5" width="30" height="5" fill="#FFFFFF" />
          <rect x="9.2" y="0" width="2.6" height="20" fill="#00205B" />
          <rect x="0" y="8.7" width="30" height="2.6" fill="#00205B" />
        </>
      );

    case "DK":
      return (
        <>
          <rect width="30" height="20" fill="#C60C30" />
          <rect x="8.5" y="0" width="3.6" height="20" fill="#FFFFFF" />
          <rect x="0" y="8.2" width="30" height="3.6" fill="#FFFFFF" />
        </>
      );

    case "CH":
      return (
        <>
          <rect width="30" height="20" fill="#D52B1E" />
          <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
          <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
        </>
      );

    case "IT":
      return (
        <>
          <rect x="0" y="0" width="10" height="20" fill="#009246" />
          <rect x="10" y="0" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" y="0" width="10" height="20" fill="#CE2B37" />
        </>
      );

    case "ES":
      return (
        <>
          <rect x="0" y="0" width="30" height="5" fill="#AA151B" />
          <rect x="0" y="5" width="30" height="10" fill="#F1BF00" />
          <rect x="0" y="15" width="30" height="5" fill="#AA151B" />
          <rect x="6.5" y="7.2" width="3.8" height="5.4" rx="1" fill="#AA151B" />
          <circle cx="8.4" cy="9.9" r="1.0" fill="#F1BF00" />
        </>
      );

    case "BE":
      return (
        <>
          <rect x="0" y="0" width="10" height="20" fill="#111111" />
          <rect x="10" y="0" width="10" height="20" fill="#FAE042" />
          <rect x="20" y="0" width="10" height="20" fill="#ED2939" />
        </>
      );

    case "AT":
      return (
        <>
          <rect x="0" y="0" width="30" height="6.7" fill="#ED2939" />
          <rect x="0" y="6.65" width="30" height="6.7" fill="#FFFFFF" />
          <rect x="0" y="13.3" width="30" height="6.7" fill="#ED2939" />
        </>
      );

    case "JP":
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <circle cx="15" cy="10" r="5.6" fill="#BC002D" />
        </>
      );

    case "KR":
      return (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <path d="M10.2 10 A4.8 4.8 0 0 1 19.8 10 A2.4 2.4 0 0 1 15 10 A2.4 2.4 0 0 0 10.2 10 Z" fill="#CD2E3A" />
          <path d="M10.2 10 A4.8 4.8 0 0 0 19.8 10 A2.4 2.4 0 0 0 15 10 A2.4 2.4 0 0 1 10.2 10 Z" fill="#0047A0" />
          <g stroke="#111111" strokeWidth="1.2">
            <line x1="5" y1="6.2" x2="7.8" y2="3.8" />
            <line x1="22.2" y1="3.8" x2="25" y2="6.2" />
            <line x1="5" y1="13.8" x2="7.8" y2="16.2" />
            <line x1="22.2" y1="16.2" x2="25" y2="13.8" />
          </g>
        </>
      );

    case "BD":
      return (
        <>
          <rect width="30" height="20" fill="#006A4E" />
          <circle cx="13.6" cy="10" r="5.6" fill="#F42A41" />
        </>
      );

    case "EU":
      return (
        <>
          <rect width="30" height="20" fill="#003399" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={15 + Math.cos(rad) * 5.8}
                cy={10 + Math.sin(rad) * 5.8}
                r="0.7"
                fill="#FFCC00"
              />
            );
          })}
        </>
      );

    default:
      return null;
  }
}

function CountryFlag({ code, country, flag, size = 20, shape = "rect", className = "", title }) {
  const iso = normalizeCountryCode(code || country || flag);
  const svgContent = renderFlagSvg(iso);

  if (!svgContent) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
        style={{ width: size, height: size }}
        title={title || "Global"}
      >
        <Globe2 className="w-full h-full text-sky-500" />
      </span>
    );
  }

  const width = size;
  const height = shape === "circle" ? size : Math.round(size * 0.68);
  const radiusClass = shape === "circle" ? "rounded-full" : "rounded-[3px]";

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 border border-slate-900/15 shadow-[0_1px_2px_rgba(15,23,42,0.12)] ${radiusClass} ${className}`}
      style={{ width, height }}
      title={title || iso}
      aria-label={`${iso} flag`}
    >
      <svg
        viewBox="0 0 30 20"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        {svgContent}
      </svg>
    </span>
  );
}

export default CountryFlag;
