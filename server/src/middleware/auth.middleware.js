import { verifyAccessToken } from "../utils/jwt.js";

/**
 * Authorization: Bearer <token> 헤더로 JWT 검증
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }
  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }
  try {
    req.auth = verifyAccessToken(token);
    next();
  } catch {
    return res.status(401).json({ message: "유효하지 않거나 만료된 토큰입니다." });
  }
}
