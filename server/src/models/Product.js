import mongoose from "mongoose";

/** MOOD · TABLE · OBJECT · SPACE · ACC */
export const PRODUCT_CATEGORIES = ["MOOD", "TABLE", "OBJECT", "SPACE", "ACC"];

const colorOptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "색상 이름은 필수입니다."],
      trim: true,
    },
    hex: {
      type: String,
      required: [true, "색상 코드는 필수입니다."],
      trim: true,
    },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, "SKU는 필수입니다."],
      trim: true,
      unique: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, "상품 이름은 필수입니다."],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "상품 가격은 필수입니다."],
      min: [0, "가격은 0 이상이어야 합니다."],
    },
    category: {
      type: String,
      required: [true, "카테고리는 필수입니다."],
      enum: {
        values: PRODUCT_CATEGORIES,
        message: "카테고리는 MOOD, TABLE, OBJECT, SPACE, ACC 중 하나여야 합니다.",
      },
    },
    /** Cloudinary 등에 업로드된 대표 이미지 URL */
    image: {
      type: String,
      required: [true, "상품 이미지 URL은 필수입니다."],
      trim: true,
    },
    /** 상세 페이지 갤러리용 추가 이미지 URL */
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v) => Array.isArray(v) && v.length <= 10,
        message: "상세 이미지는 최대 10개까지 등록할 수 있습니다.",
      },
    },
    /** 선택 가능 색상 (이름 + 표시용 hex) */
    colors: {
      type: [colorOptionSchema],
      default: [],
      validate: {
        validator: (v) => Array.isArray(v) && v.length <= 20,
        message: "색상은 최대 20개까지 등록할 수 있습니다.",
      },
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    stock: {
      type: Number,
      required: [true, "재고 수량은 필수입니다."],
      min: [0, "재고는 0 이상이어야 합니다."],
      default: 0,
    },
  },
  { timestamps: true },
);

productSchema.index({ category: 1 });
productSchema.index({ createdAt: -1 });

export const Product =
  mongoose.models.Product ?? mongoose.model("Product", productSchema);
