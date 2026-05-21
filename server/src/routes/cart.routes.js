import { Router } from "express";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cart.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

/** GET /api/cart — 내 장바구니 조회 */
router.get("/", getCart);

/** POST /api/cart/items — 상품 담기 */
router.post("/items", addCartItem);

/** PATCH /api/cart/items/:itemId — 항목 수정 */
router.patch("/items/:itemId", updateCartItem);

/** DELETE /api/cart/items/:itemId — 항목 삭제 */
router.delete("/items/:itemId", removeCartItem);

/** DELETE /api/cart — 장바구니 비우기 */
router.delete("/", clearCart);

export { router as cartRouter };
