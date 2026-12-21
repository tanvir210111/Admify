import { useState } from "react";
import { getApiUrl } from "../../lib/api";

export default function UserAvatar({
  user,
  src,
  name,
  className = "w-9 h-9",
  roundedClass = "rounded-full",
  textClass = "text-xs font-bold",
  gradientClass = "from-cyan-500 via-blue-600 to-purple-600",
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const rawAvatar = src ?? user?.avatar ?? "";
  const resolvedSrc = rawAvatar
    ? rawAvatar.startsWith("data:") || rawAvatar.startsWith("blob:")
      ? rawAvatar
      : getApiUrl(rawAvatar)
    : "";

  const displayName =
    name ||
    user?.user_metadata?.full_name ||
    user?.name ||
    user?.agencyName ||
    "User";
  const initial = displayName.trim().charAt(0).toUpperCase() || "U";

  const showImage = Boolean(resolvedSrc) && failedSrc !== resolvedSrc;

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center bg-gradient-to-tr ${gradientClass} text-white select-none ${roundedClass} ${className}`}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={displayName}
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={textClass}>{initial}</span>
      )}
    </div>
  );
}
