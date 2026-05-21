import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "paid",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
  "refunded",
];

export const PAYMENT_STATUSES = ["pending", "completed", "failed"];

export const DELIVERY_METHODS = ["parcel", "pickup"];

export const PAYMENT_METHODS = [
  "card",
  "bank_transfer",
  "naver_pay",
  "kakao_pay",
];

export const GIFT_OPTIONS = [
  { id: "none", name: "사은품 없음" },
  { id: "led_candle", name: "미니 LED 캔들 라이트" },
  { id: "bulb_pack", name: "LED 전구 15W 2구" },
  { id: "diffuser_sample", name: "디퓨저 오일 샘플" },
  { id: "cable_clip", name: "케이블 클립 세트" },
];

/** 10만원 이상 무료 배송 (택배) */
export const FREE_SHIPPING_THRESHOLD = 100_000;

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "상품은 필수입니다."],
    },
    sku: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "" },
    color: { type: String, trim: true, default: "" },
    colorHex: { type: String, trim: true, default: "" },
    quantity: {
      type: Number,
      required: true,
      min: [1, "수량은 1 이상이어야 합니다."],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, "단가는 0 이상이어야 합니다."],
    },
    lineTotal: {
      type: Number,
      required: true,
      min: [0, "합계는 0 이상이어야 합니다."],
    },
  },
  { _id: true },
);

const shippingSchema = new mongoose.Schema(
  {
    recipientName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    address1: { type: String, required: true, trim: true },
    address2: { type: String, trim: true, default: "" },
    deliveryMemo: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const pricingSchema = new mongoose.Schema(
  {
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const giftSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const reviewSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      trim: true,
      maxlength: [100, "리뷰는 100자 이내로 작성해 주세요."],
      default: "",
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v) => Array.isArray(v) && v.length <= 3,
        message: "리뷰 사진은 최대 3장까지 등록할 수 있습니다.",
      },
    },
    createdAt: { type: Date },
  },
  { _id: false },
);

const paymentSchema = new mongoose.Schema(
  {
    method: { type: String, trim: true, default: "card" },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "pending",
    },
    paidAt: { type: Date },
    transactionId: { type: String, trim: true, default: "" },
    merchantUid: { type: String, trim: true, default: "" },
    paymentEmail: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "paid",
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "주문 상품이 1개 이상 필요합니다.",
      },
    },
    shipping: { type: shippingSchema, required: true },
    deliveryMethod: {
      type: String,
      enum: DELIVERY_METHODS,
      default: "parcel",
    },
    gift: { type: giftSchema, required: true },
    pricing: { type: pricingSchema, required: true },
    payment: { type: paymentSchema, default: () => ({}) },
    cartItemIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    customerNote: { type: String, trim: true, default: "" },
    review: { type: reviewSchema, default: undefined },
    orderedAt: { type: Date, default: Date.now },
    paidAt: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ orderNo: 1 }, { unique: true });
orderSchema.index(
  { "payment.transactionId": 1 },
  { unique: true, sparse: true },
);
orderSchema.index(
  { "payment.merchantUid": 1 },
  { unique: true, sparse: true },
);

export const Order =
  mongoose.models.Order ?? mongoose.model("Order", orderSchema);
