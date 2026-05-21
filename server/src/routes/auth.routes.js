import { Router } from "express";
import { getMe, login } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

// 이메일·비밀번호 로그인 (성공 시 JWT access token 발급)
router.post("/login", login);

// 로그인 JWT로 내 유저 정보 조회 (Authorization: Bearer <token>)
router.get("/me", requireAuth, getMe);

export { router as authRouter };
