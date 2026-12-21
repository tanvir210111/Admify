import { useRef, useState } from "react";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import UserAvatar from "./UserAvatar";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 3 * 1024 * 1024;

export default function ProfilePhotoUploader({
  displayName,
  subtitle = "JPG, PNG, or WEBP • Max 3MB",
  onUploaded,
  compact = false,
}) {
  const { user, updateUser } = useAuth();
  const { isLight } = useTheme();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const hasAvatar = Boolean(user?.avatar);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Please select a valid JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Profile photo must be 3MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", file);

    setUploading(true);
    try {
      const res = await api.post("/api/users/avatar", formData);
      const updatedUser = res?.data?.user;
      const newAvatar = res?.data?.avatar ?? updatedUser?.avatar ?? "";
      if (updatedUser && updateUser) {
        updateUser(updatedUser);
      } else if (newAvatar && updateUser) {
        updateUser({ avatar: newAvatar });
      }
      if (onUploaded) onUploaded(newAvatar, updatedUser);
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(err?.message || "Failed to upload profile photo");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!hasAvatar || removing || uploading) return;
    setRemoving(true);
    try {
      const res = await api.delete("/api/users/avatar");
      const updatedUser = res?.data?.user;
      if (updatedUser && updateUser) {
        updateUser(updatedUser);
      } else if (updateUser) {
        updateUser({ avatar: "" });
      }
      if (onUploaded) onUploaded("", updatedUser);
      toast.success("Profile photo removed.");
    } catch (err) {
      toast.error(err?.message || "Failed to remove profile photo");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        compact
          ? ""
          : `p-4 sm:p-5 rounded-2xl border ${
              isLight
                ? "bg-slate-50 border-slate-200"
                : "bg-[#07142D]/70 border-slate-800"
            }`
      }`}
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || removing}
          className="relative group shrink-0 rounded-2xl focus:outline-none cursor-pointer"
          title="Change profile photo"
        >
          <UserAvatar
            user={user}
            name={displayName}
            className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-cyan-500/35 shadow-md"
            roundedClass="rounded-2xl"
            textClass="text-2xl font-extrabold"
          />
          <span className="absolute inset-0 rounded-2xl bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Camera className="w-5 h-5" />
            )}
          </span>
          <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-cyan-500 text-white shadow-md flex items-center justify-center border-2 border-white">
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        <div className="min-w-0">
          <h3 className={`text-sm font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
            Profile Photo
          </h3>
          <p className={`text-xs mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || removing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#050B1F] font-bold text-xs transition-all shadow-sm cursor-pointer disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{uploading ? "Uploading..." : hasAvatar ? "Change Photo" : "Upload Photo"}</span>
        </button>

        {hasAvatar && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={uploading || removing}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
              isLight
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
            }`}
            title="Remove profile photo"
          >
            {removing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>Remove</span>
          </button>
        )}
      </div>
    </div>
  );
}
