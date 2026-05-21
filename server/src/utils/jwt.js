import jwt from "jsonwebtoken";

export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "7d";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set (min 16 chars) in production");
  }
  return "dev-only-jwt-secret-change-me";
}

/**
 * @param {{ _id: import("mongoose").Types.ObjectId | string, email: string, user_type: string }} user
 */
export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      user_type: user.user_type,
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN },
  );
}

/**
 * @param {string} token
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}
