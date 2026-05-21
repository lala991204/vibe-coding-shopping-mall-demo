import { Router } from "express";
import {
  cancelMyOrder,
  createOrder,
  getOrderById,
  listMyOrders,
  listOrdersAdmin,
  submitOrderReview,
  updateOrderStatus,
} from "../controllers/orders.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/requireAdmin.middleware.js";

const router = Router();

router.use(requireAuth);

/** POST /api/orders — 주문 생성 */
router.post("/", createOrder);

/** GET /api/orders — 내 주문 목록 */
router.get("/", listMyOrders);

/** GET /api/orders/admin/list — 관리자 주문 목록 */
router.get("/admin/list", requireAdmin, listOrdersAdmin);

/** GET /api/orders/:id — 주문 상세 */
router.get("/:id", getOrderById);

/** POST /api/orders/:id/cancel — 고객 주문 취소 */
router.post("/:id/cancel", cancelMyOrder);

/** POST /api/orders/:id/review — 배송 완료 주문 리뷰 */
router.post("/:id/review", submitOrderReview);

/** PATCH /api/orders/:id/status — 관리자 상태 변경 */
router.patch("/:id/status", requireAdmin, updateOrderStatus);

export { router as ordersRouter };
