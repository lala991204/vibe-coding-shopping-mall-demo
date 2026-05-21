import mongoose from "mongoose";
import { Cart } from "../models/Cart.js";
import { PRODUCT_CATEGORIES, Product } from "../models/Product.js";

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function normalizeSku(sku) {
  return String(sku).trim().toUpperCase();
}

function parsePrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parseStock(value) {
  if (value === undefined || value === null || value === "") return 0;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) return null;
  return n;
}

const MAX_GALLERY_IMAGES = 10;
const MAX_COLORS = 20;

function normalizeHex(hex, fallback = "#CCCCCC") {
  let h = String(hex ?? fallback).trim();
  if (!h.startsWith("#")) h = `#${h}`;
  if (!/^#[0-9A-Fa-f]{6}$/.test(h)) return null;
  return h.toUpperCase();
}

/** 색상 { name, hex } 배열 정규화 (구형 문자열 배열 호환) */
function parseColors(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;

  const result = [];
  const seen = new Set();

  for (const item of value) {
    let name = "";
    let hex = null;

    if (typeof item === "string") {
      name = item.trim();
      hex = normalizeHex("#CCCCCC");
    } else if (item && typeof item === "object") {
      name = String(item.name ?? "").trim();
      hex = normalizeHex(item.hex);
    }

    if (!name || !hex) {
      if (item && typeof item === "object" && String(item.name ?? "").trim()) {
        return null;
      }
      continue;
    }

    if (seen.has(name)) continue;
    seen.add(name);
    result.push({ name, hex });
  }

  if (result.length > MAX_COLORS) return null;
  return result;
}

/** 상세 갤러리 URL 배열 정규화 */
function parseImages(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const urls = value
    .map((u) => String(u).trim())
    .filter((u) => u.length > 0);
  if (urls.length > MAX_GALLERY_IMAGES) return null;
  return urls;
}

const DEFAULT_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;

function parsePage(value) {
  const n = parseInt(String(value ?? "1"), 10);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

function parseLimit(value, defaultLimit = DEFAULT_PAGE_SIZE) {
  if (value === undefined || value === null || value === "") return defaultLimit;
  const n = parseInt(String(value), 10);
  if (!Number.isInteger(n) || n < 1) return null;
  return Math.min(n, MAX_PAGE_SIZE);
}

function handleProductError(err, res) {
  if (err.code === 11000) {
    return res.status(409).json({ message: "이미 사용 중인 SKU입니다." });
  }
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    const msg =
      first && typeof first === "object" && "message" in first
        ? String(first.message)
        : err.message;
    return res.status(400).json({ message: msg });
  }
  console.error(err);
  return res.status(500).json({ message: "서버 오류가 발생했습니다." });
}

/**
 * POST /api/products — 상품 등록 (관리자)
 * body: { sku, name, price, category, image, images?, colors?, stock?, description? }
 */
export async function createProduct(req, res) {
  try {
    const { sku, name, price, category, image, images, colors, description, stock } =
      req.body;

    if (!sku || !String(sku).trim()) {
      return res.status(400).json({ message: "SKU는 필수입니다." });
    }
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "상품 이름은 필수입니다." });
    }
    if (price === undefined || price === null || price === "") {
      return res.status(400).json({ message: "상품 가격은 필수입니다." });
    }
    if (!category) {
      return res.status(400).json({ message: "카테고리는 필수입니다." });
    }
    if (!image || !String(image).trim()) {
      return res.status(400).json({ message: "대표이미지 URL은 필수입니다." });
    }

    const parsedPrice = parsePrice(price);
    if (parsedPrice === null) {
      return res.status(400).json({ message: "가격은 0 이상의 숫자여야 합니다." });
    }

    const parsedStock = parseStock(stock);
    if (parsedStock === null) {
      return res.status(400).json({ message: "재고는 0 이상의 정수여야 합니다." });
    }

    if (!PRODUCT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: `카테고리는 ${PRODUCT_CATEGORIES.join(", ")} 중 하나여야 합니다.`,
      });
    }

    const parsedImages = parseImages(images);
    if (parsedImages === null) {
      return res.status(400).json({
        message: `상세 이미지는 URL 배열이며 최대 ${MAX_GALLERY_IMAGES}개까지 등록할 수 있습니다.`,
      });
    }

    const parsedColors = parseColors(colors);
    if (parsedColors === null) {
      return res.status(400).json({
        message: `색상은 문자열 배열이며 최대 ${MAX_COLORS}개까지 등록할 수 있습니다.`,
      });
    }

    const mainImage = String(image).trim();
    const galleryImages = parsedImages.filter((url) => url !== mainImage);

    const product = await Product.create({
      sku: normalizeSku(sku),
      name: String(name).trim(),
      price: parsedPrice,
      category,
      image: mainImage,
      images: galleryImages,
      colors: parsedColors,
      description:
        description === undefined || description === null
          ? ""
          : String(description).trim(),
      stock: parsedStock,
    });

    return res.status(201).json({
      message: "상품이 등록되었습니다.",
      product,
    });
  } catch (err) {
    return handleProductError(err, res);
  }
}

/**
 * GET /api/products
 * query: ?page=1&limit=5&category=MOOD&search=키워드
 */
export async function listProducts(req, res) {
  try {
    const filter = {};
    const { category, search } = req.query;

    const page = parsePage(req.query.page);
    if (page === null) {
      return res.status(400).json({ message: "page는 1 이상의 정수여야 합니다." });
    }

    const limit = parseLimit(req.query.limit);
    if (limit === null) {
      return res.status(400).json({ message: "limit는 1 이상의 정수여야 합니다." });
    }

    if (category) {
      if (!PRODUCT_CATEGORIES.includes(category)) {
        return res.status(400).json({
          message: `category must be one of: ${PRODUCT_CATEGORIES.join(", ")}`,
        });
      }
      filter.category = category;
    }

    const searchTerm =
      search !== undefined && search !== null ? String(search).trim() : "";
    if (searchTerm) {
      filter.name = { $regex: searchTerm, $options: "i" };
    }

    const total = await Product.countDocuments(filter);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const skip = (page - 1) * limit;

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    return handleProductError(err, res);
  }
}

/** GET /api/products/:id */
export async function getProductById(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid product id" });
  }

  try {
    const product = await Product.findById(id).lean();
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.json(product);
  } catch (err) {
    return handleProductError(err, res);
  }
}

/** PATCH /api/products/:id */
export async function updateProduct(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid product id" });
  }

  try {
    const { sku, name, price, category, image, images, colors, description, stock } =
      req.body;
    const update = {};

    if (sku !== undefined) update.sku = normalizeSku(sku);
    if (name !== undefined) update.name = String(name).trim();
    if (price !== undefined) {
      const parsedPrice = parsePrice(price);
      if (parsedPrice === null) {
        return res.status(400).json({ message: "price must be a number >= 0" });
      }
      update.price = parsedPrice;
    }
    if (category !== undefined) {
      if (!PRODUCT_CATEGORIES.includes(category)) {
        return res.status(400).json({
          message: `category must be one of: ${PRODUCT_CATEGORIES.join(", ")}`,
        });
      }
      update.category = category;
    }
    if (image !== undefined) update.image = String(image).trim();
    if (images !== undefined) {
      const parsedImages = parseImages(images);
      if (parsedImages === null) {
        return res.status(400).json({
          message: `상세 이미지는 URL 배열이며 최대 ${MAX_GALLERY_IMAGES}개까지 등록할 수 있습니다.`,
        });
      }
      const main =
        update.image !== undefined
          ? update.image
          : (await Product.findById(id).select("image").lean())?.image ?? "";
      update.images = parsedImages.filter((url) => url !== main);
    }
    if (colors !== undefined) {
      const parsedColors = parseColors(colors);
      if (parsedColors === null) {
        return res.status(400).json({
          message: `색상은 문자열 배열이며 최대 ${MAX_COLORS}개까지 등록할 수 있습니다.`,
        });
      }
      update.colors = parsedColors;
    }
    if (description !== undefined) {
      update.description =
        description === null ? "" : String(description).trim();
    }
    if (stock !== undefined) {
      const parsedStock = parseStock(stock);
      if (parsedStock === null) {
        return res.status(400).json({ message: "stock must be an integer >= 0" });
      }
      update.stock = parsedStock;
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    const product = await Product.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json(product);
  } catch (err) {
    return handleProductError(err, res);
  }
}

/** DELETE /api/products/:id */
export async function deleteProduct(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid product id" });
  }

  try {
    const product = await Product.findByIdAndDelete(id).lean();
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    await Cart.updateMany(
      { "items.product": id },
      { $pull: { items: { product: id } } },
    );
    return res.status(204).send();
  } catch (err) {
    return handleProductError(err, res);
  }
}
