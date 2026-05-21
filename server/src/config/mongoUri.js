/**
 * 로그용: MONGODB_URI에서 호스트(및 mongodb:// 인 경우 포트)만 추출. 자격 증명은 노출하지 않음.
 * @param {string} uri
 */
export function getMongoUriHostLabel(uri) {
  if (!uri || typeof uri !== "string") return "(MONGODB_URI 없음)";

  const trimmed = uri.trim();
  // mongodb+srv://user:pass@host/db  → host
  const at = trimmed.lastIndexOf("@");
  if (at !== -1 && /^mongodb(\+srv)?:\/\//i.test(trimmed)) {
    const afterAt = trimmed.slice(at + 1);
    const end = afterAt.search(/[/?#]/);
    return end === -1 ? afterAt : afterAt.slice(0, end);
  }

  // mongodb://host:port/db 또는 mongodb://user:pass@host:port/db
  const m = trimmed.match(/^mongodb:\/\/?([^/?#]+)/i);
  if (!m) return trimmed;

  let authority = m[1];
  if (authority.includes("@")) {
    authority = authority.slice(authority.lastIndexOf("@") + 1);
  }
  return authority;
}
