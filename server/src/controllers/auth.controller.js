import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { JWT_EXPIRES_IN, signAccessToken } from "../utils/jwt.js";
import { toPublicUser } from "../utils/publicUser.js";

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "email and password are required",
      });
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password",
    );

    const invalidMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";

    if (!user) {
      return res.status(401).json({ message: invalidMessage });
    }

    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
      return res.status(401).json({ message: invalidMessage });
    }

    const token = signAccessToken(user);

    return res.json({
      message: "로그인에 성공했습니다.",
      token,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRES_IN,
      user: toPublicUser(user),
    });
  } catch (err) {
    if (err.message?.includes("JWT_SECRET")) {
      console.error(err);
      return res.status(500).json({ message: "Server configuration error" });
    }
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * JWT 토큰(req.auth)의 sub(유저 id)로 DB에서 유저 조회
 * Authorization: Bearer <access_token>
 */
export async function getMe(req, res) {
  try {
    const user = await User.findById(req.auth.sub).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
