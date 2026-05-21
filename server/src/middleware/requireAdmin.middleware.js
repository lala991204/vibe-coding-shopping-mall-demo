/**
 * requireAuth 이후 사용. JWT payload의 user_type이 admin인지 확인
 */
export function requireAdmin(req, res, next) {
  if (req.auth?.user_type !== "admin") {
    return res.status(403).json({ message: "관리자 권한이 필요합니다." });
  }
  next();
}
