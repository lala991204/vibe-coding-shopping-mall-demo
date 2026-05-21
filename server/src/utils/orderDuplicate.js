import { Order } from "../models/Order.js";

/**
 * 동일 결제(imp_uid)로 이미 만든 주문 — 재시도·중복 요청 시 완료 처리용
 * (같은 상품을 다시 주문하는 것은 막지 않음)
 * @param {string} userId
 * @param {string} impUid
 */
export async function findExistingOrderForPayment(userId, impUid) {
  const uid = String(impUid ?? "").trim();
  if (!uid || !userId) return null;

  return Order.findOne({
    user: userId,
    "payment.transactionId": uid,
  })
    .populate("user", "name email")
    .lean();
}
