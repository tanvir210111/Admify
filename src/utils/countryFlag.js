const EMOJI_TO_CODE = {
  "🇺🇸": "US",
  "🇬🇧": "GB",
  "🇨🇦": "CA",
  "🇦🇺": "AU",
  "🇩🇪": "DE",
  "🇫🇷": "FR",
  "🇳🇱": "NL",
  "🇮🇪": "IE",
  "🇸🇪": "SE",
  "🇫🇮": "FI",
  "🇳🇴": "NO",
  "🇩🇰": "DK",
  "🇨🇭": "CH",
  "🇮🇹": "IT",
  "🇪🇸": "ES",
  "🇧🇪": "BE",
  "🇦🇹": "AT",
  "🇯🇵": "JP",
  "🇰🇷": "KR",
  "🇳🇿": "NZ",
  "🇧🇩": "BD",
  "🌍": "GLOBAL",
  "🌎": "GLOBAL",
  "🌏": "GLOBAL",
  "🌐": "GLOBAL",
};

const NAME_TO_CODE = {
  US: "US",
  USA: "US",
  "UNITED STATES": "US",
  "UNITED STATES OF AMERICA": "US",
  GB: "GB",
  UK: "GB",
  "UNITED KINGDOM": "GB",
  ENGLAND: "GB",
  CA: "CA",
  CANADA: "CA",
  AU: "AU",
  AUSTRALIA: "AU",
  DE: "DE",
  GERMANY: "DE",
  FR: "FR",
  FRANCE: "FR",
  NL: "NL",
  NETHERLANDS: "NL",
  "THE NETHERLANDS": "NL",
  IE: "IE",
  IRELAND: "IE",
  SE: "SE",
  SWEDEN: "SE",
  FI: "FI",
  FINLAND: "FI",
  NO: "NO",
  NORWAY: "NO",
  DK: "DK",
  DENMARK: "DK",
  CH: "CH",
  SWITZERLAND: "CH",
  IT: "IT",
  ITALY: "IT",
  ES: "ES",
  SPAIN: "ES",
  BE: "BE",
  BELGIUM: "BE",
  AT: "AT",
  AUSTRIA: "AT",
  JP: "JP",
  JAPAN: "JP",
  KR: "KR",
  "SOUTH KOREA": "KR",
  KOREA: "KR",
  NZ: "NZ",
  "NEW ZEALAND": "NZ",
  BD: "BD",
  BANGLADESH: "BD",
  GLOBAL: "GLOBAL",
  INTERNATIONAL: "GLOBAL",
  EUROPE: "EU",
  EU: "EU",
};

export function stripLeadingFlagEmoji(value = "") {
  return String(value)
    .replace(/^[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]\s*/g, "")
    .replace(/^(?:🌍|🌎|🌏|🌐)\s*/g, "")
    .trim();
}

export function normalizeCountryCode(input) {
  if (!input) return "GLOBAL";
  const raw = String(input).trim();
  if (EMOJI_TO_CODE[raw]) return EMOJI_TO_CODE[raw];

  const emojiMatch = raw.match(/[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]/);
  if (emojiMatch && EMOJI_TO_CODE[emojiMatch[0]]) {
    return EMOJI_TO_CODE[emojiMatch[0]];
  }

  const cleaned = stripLeadingFlagEmoji(raw).toUpperCase();
  if (NAME_TO_CODE[cleaned]) return NAME_TO_CODE[cleaned];

  for (const [key, code] of Object.entries(NAME_TO_CODE)) {
    if (key.length > 2 && cleaned.includes(key)) {
      return code;
    }
  }
  return "GLOBAL";
}
