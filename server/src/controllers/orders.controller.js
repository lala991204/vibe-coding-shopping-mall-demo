import mongoose from "mongoose";
import { Cart } from "../models/Cart.js";
import {
  DELIVERY_METHODS,
  FREE_SHIPPING_THRESHOLD,
  GIFT_OPTIONS,
  Order,
  ORDER_STATUSES,
  PAYMENT_METHODS,
} from "../models/Order.js";
import { Product } from "../models/Product.js";
import {
  fetchPortonePayment,
  isPortonePaymentNotFoundError,
  PortoneError,
  rollbackPortonePayment,
  verifyPortonePayment,
} from "../services/portone.service.js";
import { findExistingOrderForPayment } from "../utils/orderDuplicate.js";

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function getUserId(req) {
  return req.auth?.sub;
}

function parseColor(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function getProductColorNames(product) {
  return (product.colors ?? [])
    .map((c) => (typeof c === "string" ? parseColor(c) : parseColor(c?.name)))
    .filter((c) => c.length > 0);
}

function resolveItemColor(product, color) {
  const available = getProductColorNames(product);
  const normalized = parseColor(color);
  if (available.length === 0) return "";
  if (!normalized || !available.includes(normalized)) return null;
  return normalized;
}

function findColorHex(product, colorName) {
  const name = parseColor(colorName);
  if (!name) return "";
  for (const c of product.colors ?? []) {
    if (typeof c === "string") continue;
    if (parseColor(c?.name) === name) {
      return String(c.hex ?? "").trim().toUpperCase();
    }
  }
  return "";
}

function calcShippingFee(subtotal, deliveryMethod) {
  if (deliveryMethod === "pickup") return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 3_000;
}

function parseDeliveryMethod(value) {
  const id = String(value ?? "parcel").trim();
  return DELIVERY_METHODS.includes(id) ? id : null;
}

function parsePaymentMethod(value) {
  const id = String(value ?? "").trim();
  return PAYMENT_METHODS.includes(id) ? id : null;
}

function parseGift(value) {
  const id = String(value?.id ?? value ?? "none").trim();
  const found = GIFT_OPTIONS.find((g) => g.id === id);
  if (!found) return null;
  return { id: found.id, name: found.name };
}

function getOrderNoPrefix(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `LJ-${y}${m}${d}-`;
}

/** 당일 마지막 주문번호 +1 (countDocuments 대신 — 삭제·동시 요청에 안전) */
async function generateOrderNo() {
  const prefix = getOrderNoPrefix();
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const latest = await Order.findOne({
    orderNo: new RegExp(`^${escaped}\\d{5}$`),
  })
    .sort({ orderNo: -1 })
    .select("orderNo")
    .lean();

  let nextSeq = 1;
  if (latest?.orderNo?.startsWith(prefix)) {
    const parsed = Number.parseInt(latest.orderNo.slice(prefix.length), 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(5, "0")}`;
}

function isDuplicateKeyOnField(err, field) {
  if (err?.code !== 11000) return false;
  const pattern = err.keyPattern ?? {};
  return Object.prototype.hasOwnProperty.call(pattern, field);
}

/**
 * orderNo 충돌 시 새 번호로 재시도, imp_uid 충돌 시 기존 주문 반환
 * @param {Record<string, unknown>} orderPayload Order.create 인자( orderNo 제외 )
 * @param {{ impUid: string, userId: string }} ctx
 */
async function createOrderWithRetry(orderPayload, { impUid, userId }) {
  const maxAttempts = 8;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const orderNo = await generateOrderNo();
    try {
      const order = await Order.create({ ...orderPayload, orderNo });
      return { order, alreadyProcessed: false };
    } catch (createErr) {
      if (isDuplicateKeyOnField(createErr, "orderNo")) {
        if (attempt < maxAttempts - 1) continue;
        throw createErr;
      }

      if (
        isDuplicateKeyOnField(createErr, "payment.transactionId") ||
        isDuplicateKeyOnField(createErr, "payment.merchantUid")
      ) {
        const existing = await findExistingOrderForPayment(userId, impUid);
        if (existing) {
          return { order: existing, alreadyProcessed: true };
        }
      }

      throw createErr;
    }
  }

  throw new Error("주문 번호를 생성하지 못했습니다.");
}

function handleOrderError(err, res) {
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    const msg =
      first && typeof first === "object" && "message" in first
        ? String(first.message)
        : err.message;
    return res.status(400).json({ message: msg });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "주문 번호가 중복되었습니다. 다시 시도해 주세요." });
  }
  console.error(err);
  return res.status(500).json({ message: "서버 오류가 발생했습니다." });
}

function parseShipping(body) {
  const s = body?.shipping ?? body;
  const recipientName = String(s.recipientName ?? "").trim();
  const phone = String(s.phone ?? "").trim();
  const postalCode = String(s.postalCode ?? "").trim();
  const address1 = String(s.address1 ?? "").trim();
  const address2 = String(s.address2 ?? "").trim();
  const deliveryMemo = String(s.deliveryMemo ?? "").trim();

  if (!recipientName || !phone || !postalCode || !address1) {
    return null;
  }

  return {
    recipientName,
    phone,
    postalCode,
    address1,
    address2,
    deliveryMemo,
  };
}

function buildOrderItemSnapshot(cartLine, product) {
  const unitPrice = cartLine.unitPrice ?? product.price;
  const quantity = cartLine.quantity;
  const color = resolveItemColor(product, cartLine.color);
  if (color === null) {
    throw new Error(`"${product.name}"의 색상을 확인해 주세요.`);
  }

  return {
    product: product._id,
    sku: product.sku,
    name: product.name,
    image: product.image,
    category: product.category ?? "",
    color,
    colorHex: findColorHex(product, color),
    quantity,
    unitPrice,
    lineTotal: unitPrice * quantity,
  };
}

/**
 * POST /api/orders — 주문 생성
 * body: { cartItemIds, shipping, deliveryMethod, paymentMethod, gift, imp_uid?, merchant_uid?, paid_amount?, customerNote? }
 */
export async function createOrder(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }

  try {
    const { cartItemIds, customerNote } = req.body;
    const shipping = parseShipping(req.body);
    const deliveryMethod = parseDeliveryMethod(req.body.deliveryMethod);
    const paymentMethod = parsePaymentMethod(req.body.paymentMethod);
    const gift = parseGift(req.body.gift);

    if (!shipping) {
      return res.status(400).json({
        message: "수령인, 연락처, 우편번호, 주소는 필수입니다.",
      });
    }
    if (!deliveryMethod) {
      return res.status(400).json({ message: "배송 방법을 선택해 주세요." });
    }
    if (!paymentMethod) {
      return res.status(400).json({ message: "결제 방법을 선택해 주세요." });
    }
    if (!gift) {
      return res.status(400).json({ message: "사은품 옵션을 선택해 주세요." });
    }

    if (!Array.isArray(cartItemIds) || cartItemIds.length === 0) {
      return res.status(400).json({ message: "주문할 장바구니 항목을 선택해 주세요." });
    }

    const ids = cartItemIds.filter((id) => isValidObjectId(id));
    if (ids.length !== cartItemIds.length) {
      return res.status(400).json({ message: "유효하지 않은 장바구니 항목이 있습니다." });
    }

    const cart = await Cart.findOne({ user: userId }).populate({
      path: "items.product",
      select: "sku name price category image stock colors",
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "장바구니가 비어 있습니다." });
    }

    const idSet = new Set(ids.map(String));
    const selectedLines = cart.items.filter((line) => idSet.has(String(line._id)));

    if (selectedLines.length !== ids.length) {
      return res.status(400).json({ message: "장바구니에서 찾을 수 없는 항목이 있습니다." });
    }

    const orderItems = [];
    for (const line of selectedLines) {
      const product = line.product;
      if (!product) {
        return res.status(404).json({ message: "상품을 찾을 수 없습니다." });
      }
      if (product.stock < line.quantity) {
        return res.status(400).json({
          message: `"${product.name}" 재고가 부족합니다. (남은 수량: ${product.stock}개)`,
        });
      }
      try {
        orderItems.push(buildOrderItemSnapshot(line, product));
      } catch (err) {
        return res.status(400).json({
          message: err instanceof Error ? err.message : "주문 항목을 확인해 주세요.",
        });
      }
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingFee = calcShippingFee(subtotal, deliveryMethod);
    const discount = 0;
    const totalAmount = subtotal + shippingFee - discount;
    const now = new Date();

    const impUid = String(req.body.imp_uid ?? "").trim();
    const clientMerchantUid = String(req.body.merchant_uid ?? "").trim();

    if (!impUid) {
      return res.status(400).json({
        message: "결제 정보(imp_uid)가 필요합니다.",
      });
    }

    const existingPaymentOrder = await findExistingOrderForPayment(
      userId,
      impUid,
    );
    if (existingPaymentOrder) {
      return res.status(200).json({
        message: "이미 처리된 주문입니다.",
        order: existingPaymentOrder,
        alreadyProcessed: true,
      });
    }

    let paymentVerified;
    try {
      paymentVerified = await verifyPortonePayment({
        impUid,
        merchantUid: clientMerchantUid,
        expectedAmount: totalAmount,
        paymentMethod,
      });
    } catch (err) {
      if (err instanceof PortoneError) {
        const notFound = isPortonePaymentNotFoundError(err);
        let cancelled = false;

        if (!notFound) {
          try {
            const portonePay = await fetchPortonePayment(impUid);
            if (String(portonePay.status ?? "").trim() === "paid") {
              cancelled = await rollbackPortonePayment(impUid, totalAmount, {
                paid: true,
              });
            }
          } catch (rollbackErr) {
            console.error("[Portone] 검증 실패 후 취소:", rollbackErr);
          }
        } else {
          console.error(
            `[Portone] imp_uid=${impUid} 조회 실패 — REST API 키가 결제 가맹점(imp78232356)과 같은지 확인`,
          );
        }

        const message = notFound
          ? "결제는 완료됐을 수 있으나 서버에서 결제 내역을 확인하지 못했습니다. Portone REST API Key·Secret을 확인해 주세요."
          : cancelled
            ? `${err.message} 결제는 자동 취소되었습니다.`
            : err.message;

        return res.status(notFound ? 502 : err.statusCode).json({
          message,
          paymentCancelled: cancelled,
          paymentLookupFailed: notFound,
        });
      }
      console.error(err);
      return res.status(502).json({
        message: "결제 검증 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      });
    }

    /** 체크아웃에서 보낸 주문번호 우선 (PG가 예전 merchant_uid를 돌려줘도 DB 충돌 방지) */
    const storeMerchantUid =
      clientMerchantUid || paymentVerified.merchantUid || "";

    const transactionId = impUid;
    let orderStatus = "paid";
    let paymentStatus = "completed";
    let paidAt = now;

    if (!paymentVerified.paid) {
      paymentStatus = "pending";
      paidAt = undefined;
    }

    let order;
    let alreadyProcessed = false;
    try {
      const created = await createOrderWithRetry(
        {
          user: userId,
          status: orderStatus,
          items: orderItems,
          shipping,
          deliveryMethod,
          gift,
          pricing: { subtotal, shippingFee, discount, totalAmount },
          payment: {
            method: paymentMethod,
            status: paymentStatus,
            paidAt,
            transactionId,
            ...(storeMerchantUid ? { merchantUid: storeMerchantUid } : {}),
            ...(paymentVerified.buyerEmail
              ? { paymentEmail: paymentVerified.buyerEmail }
              : {}),
          },
          cartItemIds: ids,
          customerNote: customerNote ? String(customerNote).trim() : "",
          orderedAt: now,
          paidAt,
        },
        { impUid, userId },
      );
      order = created.order;
      alreadyProcessed = created.alreadyProcessed;
    } catch (createErr) {
      console.error("[Order] Order.create 실패:", createErr);

      const cancelled = await rollbackPortonePayment(
        impUid,
        totalAmount,
        paymentVerified,
      );
      return res.status(500).json({
        message: cancelled
          ? "주문 저장에 실패하여 결제를 자동 취소했습니다."
          : "주문 저장에 실패했습니다.",
        paymentCancelled: cancelled,
      });
    }

    if (alreadyProcessed) {
      return res.status(200).json({
        message: "이미 처리된 주문입니다.",
        order,
        alreadyProcessed: true,
      });
    }

    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
      if (!updated) {
        await Order.findByIdAndDelete(order._id);
        const cancelled = await rollbackPortonePayment(
          impUid,
          totalAmount,
          paymentVerified,
        );
        const p = await Product.findById(item.product).lean();
        return res.status(400).json({
          message: cancelled
            ? `"${p?.name ?? "상품"}" 재고 부족으로 주문이 취소되었고 결제는 환불되었습니다.`
            : `"${p?.name ?? "상품"}" 재고가 부족합니다.`,
          paymentCancelled: cancelled,
        });
      }
    }

    for (const lineId of ids) {
      cart.items.pull(lineId);
    }
    await cart.save();

    const populated = await Order.findById(order._id)
      .populate("user", "name email")
      .lean();

    return res.status(201).json({
      message: "주문이 완료되었습니다.",
      order: populated,
      alreadyProcessed: false,
    });
  } catch (err) {
    if (err instanceof PortoneError) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    return handleOrderError(err, res);
  }
}

/** GET /api/orders — 내 주문 목록 */
export async function listMyOrders(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }

  try {
    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ orders });
  } catch (err) {
    return handleOrderError(err, res);
  }
}

/** GET /api/orders/:id — 주문 상세 (본인 또는 admin) */
export async function getOrderById(req, res) {
  const userId = getUserId(req);
  const { id } = req.params;
  const isAdmin = req.auth?.user_type === "admin";

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "유효하지 않은 주문 ID입니다." });
  }

  try {
    const order = await Order.findById(id)
      .populate("user", "name email")
      .lean();

    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다." });
    }

    if (!isAdmin && String(order.user._id ?? order.user) !== String(userId)) {
      return res.status(403).json({ message: "접근 권한이 없습니다." });
    }

    return res.json({ order });
  } catch (err) {
    return handleOrderError(err, res);
  }
}

/** GET /api/orders/admin/list — 관리자 주문 목록 */
export async function listOrdersAdmin(req, res) {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(String(req.query.limit ?? "20"), 10) || 20),
    );
    const filter = {};
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    return res.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return handleOrderError(err, res);
  }
}

const CUSTOMER_CANCELLABLE_STATUSES = ["paid", "preparing"];

const MAX_REVIEW_IMAGES = 3;
const MAX_REVIEW_IMAGE_URL_LENGTH = 2048;

function normalizeReviewImages(body) {
  let raw = body?.images;
  if (raw == null && body?.image != null) {
    const legacy = String(body.image ?? "").trim();
    raw = legacy ? [legacy] : [];
  }
  if (!Array.isArray(raw)) {
    const single = String(raw ?? "").trim();
    raw = single ? [single] : [];
  }

  const urls = [
    ...new Set(
      raw.map((item) => String(item ?? "").trim()).filter(Boolean),
    ),
  ];

  if (urls.length > MAX_REVIEW_IMAGES) {
    return {
      error: `리뷰 사진은 최대 ${MAX_REVIEW_IMAGES}장까지 등록할 수 있습니다.`,
    };
  }

  for (const url of urls) {
    if (!/^https?:\/\//i.test(url)) {
      return { error: "Cloudinary로 업로드한 이미지 URL만 등록할 수 있습니다." };
    }
    if (url.length > MAX_REVIEW_IMAGE_URL_LENGTH) {
      return { error: "이미지 URL이 너무 깁니다." };
    }
  }

  return { images: urls };
}

/** POST /api/orders/:id/review — 배송 완료 주문 리뷰 등록·수정 */
export async function submitOrderReview(req, res) {
  const userId = getUserId(req);
  const { id } = req.params;
  const content = String(req.body?.content ?? "").trim();
  const imagesResult = normalizeReviewImages(req.body);

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "유효하지 않은 주문 ID입니다." });
  }
  if (!content) {
    return res.status(400).json({ message: "리뷰 내용을 입력해 주세요." });
  }
  if (content.length > 100) {
    return res.status(400).json({ message: "리뷰는 100자 이내로 작성해 주세요." });
  }
  if (imagesResult.error) {
    return res.status(400).json({ message: imagesResult.error });
  }
  const images = imagesResult.images;

  try {
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다." });
    }
    if (String(order.user) !== String(userId)) {
      return res.status(403).json({ message: "접근 권한이 없습니다." });
    }

    if (order.status === "review_completed") {
      order.status = "delivered";
    }

    if (order.status !== "delivered") {
      return res.status(400).json({
        message: "배송 완료된 주문만 리뷰를 작성할 수 있습니다.",
      });
    }

    const hasReview = Boolean(String(order.review?.content ?? "").trim());
    const isUpdate = hasReview;

    if (isUpdate) {
      order.review.content = content;
      order.review.images = images;
      order.review.set("image", undefined);
      order.markModified("review");
      if (!order.review.createdAt) {
        order.review.createdAt = new Date();
      }
    } else {
      order.review = {
        content,
        images,
        createdAt: new Date(),
      };
    }

    await order.save();

    const populated = await Order.findById(id)
      .populate("user", "name email")
      .lean();

    return res.json({
      message: isUpdate ? "리뷰가 수정되었습니다." : "리뷰가 등록되었습니다.",
      order: populated,
    });
  } catch (err) {
    return handleOrderError(err, res);
  }
}

/** POST /api/orders/:id/cancel — 고객 주문 취소 (입금 대기·주문 확인·상품 준비 중) */
export async function cancelMyOrder(req, res) {
  const userId = getUserId(req);
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "유효하지 않은 주문 ID입니다." });
  }

  try {
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다." });
    }

    if (String(order.user) !== String(userId)) {
      return res.status(403).json({ message: "접근 권한이 없습니다." });
    }

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        message: "배송이 시작된 주문은 고객센터를 통해 취소해 주세요.",
      });
    }

    const now = new Date();
    order.status = "cancelled";
    if (!order.cancelledAt) order.cancelledAt = now;
    order.cancelReason = "고객 요청";

    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    await order.save();

    const populated = await Order.findById(id)
      .populate("user", "name email")
      .lean();

    return res.json({
      message: "주문이 취소되었습니다.",
      order: populated,
    });
  } catch (err) {
    return handleOrderError(err, res);
  }
}

/** PATCH /api/orders/:id/status — 관리자 주문 상태 변경 */
export async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status, cancelReason } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "유효하지 않은 주문 ID입니다." });
  }
  if (!status || !ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "유효한 주문 상태가 필요합니다." });
  }

  try {
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "주문을 찾을 수 없습니다." });
    }

    const prev = order.status;
    order.status = status;
    const now = new Date();

    if (status === "paid" && !order.paidAt) order.paidAt = now;
    if (status === "shipping" && !order.shippedAt) order.shippedAt = now;
    if (status === "delivered" && !order.deliveredAt) order.deliveredAt = now;
    if (status === "cancelled" || status === "refunded") {
      if (!order.cancelledAt) order.cancelledAt = now;
      if (cancelReason !== undefined) {
        order.cancelReason = String(cancelReason).trim();
      }
      if (
        (status === "cancelled" || status === "refunded") &&
        prev !== "cancelled" &&
        prev !== "refunded"
      ) {
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: item.quantity },
          });
        }
      }
    }

    await order.save();
    const populated = await Order.findById(id)
      .populate("user", "name email")
      .lean();

    return res.json({
      message: "주문 상태를 변경했습니다.",
      order: populated,
    });
  } catch (err) {
    return handleOrderError(err, res);
  }
}
