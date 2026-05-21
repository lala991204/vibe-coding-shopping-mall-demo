import { Router } from "express";
import { getMe } from "../controllers/auth.controller.js";
import {
  createUser,
  deleteUser,
  getUserById,
  listUsers,
  updateUser,
} from "../controllers/users.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

// 신규 유저 등록 (email, name, password 필수 / 비밀번호는 해시 후 저장)
router.post("/", createUser);

// 전체 유저 목록 조회 (생성일 최신순, 비밀번호 필드 제외)
router.get("/", listUsers);

// 로그인 토큰으로 내 유저 정보 조회 (/:id 보다 위에 두어야 함)
router.get("/me", requireAuth, getMe);

// 특정 유저 한 명 조회 (MongoDB ObjectId)
router.get("/:id", getUserById);

// 유저 정보 부분 수정 (보낸 필드만 갱신, 비밀번호 변경 시 재해시)
router.patch("/:id", updateUser);

// 유저 삭제 (성공 시 본문 없음 204)
router.delete("/:id", deleteUser);

export { router as usersRouter };
