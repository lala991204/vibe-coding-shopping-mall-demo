import { Router } from "express";
import { getAdminDashboard } from "../controllers/adminDashboard.controller.js";
import { listCustomersAdmin } from "../controllers/users.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/requireAdmin.middleware.js";

const router = Router();

router.use(requireAuth, requireAdmin);

/** GET /api/admin/dashboard — 대시보드 집계 */
router.get("/dashboard", getAdminDashboard);

/** GET /api/admin/customers — 고객 목록 */
router.get("/customers", listCustomersAdmin);

export { router as adminRouter };
