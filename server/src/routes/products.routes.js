import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from "../controllers/products.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/requireAdmin.middleware.js";

const router = Router();

// 목록 조회 (쿼리: ?page=1&limit=5&category=MOOD&search=키워드)
router.get("/", listProducts);

// 단건 조회
router.get("/:id", getProductById);

/** 상품 등록 — POST /api/products (Bearer JWT, admin) */
router.post("/", requireAuth, requireAdmin, createProduct);

// 수정 (관리자)
router.patch("/:id", requireAuth, requireAdmin, updateProduct);

// 삭제 (관리자)
router.delete("/:id", requireAuth, requireAdmin, deleteProduct);

export { router as productsRouter };
