import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "상품은 필수입니다."],
    },
    quantity: {
      type: Number,
      required: [true, "수량은 필수입니다."],
      min: [1, "수량은 1 이상이어야 합니다."],
      default: 1,
    },
    /** 담을 당시 단가(원). 상품 가격 변경 시에도 주문 금액 보존용 */
    unitPrice: {
      type: Number,
      min: [0, "단가는 0 이상이어야 합니다."],
    },
    /** 선택 옵션 (예: 블랙, 화이트) */
    color: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "사용자는 필수입니다."],
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

cartSchema.index({ user: 1 }, { unique: true });
cartSchema.index({ "items.product": 1 });

export const Cart =
  mongoose.models.Cart ?? mongoose.model("Cart", cartSchema);
