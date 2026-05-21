import mongoose from "mongoose";
import { Cart } from "../models/Cart.js";
import { Product } from "../models/Product.js";

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function getUserId(req) {
  return req.auth?.sub;
}

function parseQuantity(value, defaultQty = 1) {
  if (value === undefined || value === null || value === "") return defaultQty;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

function parseColor(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function getProductColors(product) {
  return (product.colors ?? [])
    .map((c) => {
      if (typeof c === "string") return parseColor(c);
      return parseColor(c?.name);
    })
    .filter((c) => c.length > 0);
}

/** 상품에 등록된 색상만 허용. 색상 옵션 없으면 빈 문자열 */
function resolveItemColor(product, color) {
  const available = getProductColors(product);
  const normalized = parseColor(color);
  if (available.length === 0) return "";
  if (!normalized || !available.includes(normalized)) return null;
  return normalized;
}

function handleCartError(err, res) {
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

async function findCartForUser(userId, { populate = true } = {}) {
  let query = Cart.findOne({ user: userId });
  if (populate) {
    query = query.populate({
      path: "items.product",
      select: "sku name price category image stock colors",
    });
  }
  return query;
}

/** 삭제된 상품 등 populate 실패 항목 제거 후 저장 */
async function removeStaleCartItems(cart) {
  if (!cart?.items?.length) return cart;

  const stale = cart.items.filter((item) => !item.product);
  if (stale.length === 0) return cart;

  for (const item of stale) {
    cart.items.pull(item._id);
  }
  await cart.save();
  return findCartForUser(cart.user);
}

async function findCartForUserCleaned(userId) {
  let cart = await findCartForUser(userId);
  if (!cart) return null;
  return removeStaleCartItems(cart);
}

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
}

function findItemIndex(cart, productId, color = "") {
  const normalizedColor = parseColor(color);
  return cart.items.findIndex(
    (item) =>
      String(item.product) === String(productId) &&
      parseColor(item.color) === normalizedColor,
  );
}

function formatCartResponse(cart) {
  return {
    cart: cart.toObject ? cart.toObject() : cart,
  };
}

/**
 * GET /api/cart — 내 장바구니 조회
 */
export async function getCart(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }

  try {
    let cart = await findCartForUser(userId);
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
      cart = await findCartForUser(userId);
    } else {
      cart = await removeStaleCartItems(cart);
    }
    return res.json(formatCartResponse(cart));
  } catch (err) {
    return handleCartError(err, res);
  }
}

/**
 * POST /api/cart/items — 장바구니에 상품 담기
 * body: { productId, quantity?, color? }
 */
export async function addCartItem(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }

  try {
    const { productId } = req.body;
    const quantity = parseQuantity(req.body.quantity);
    const color = parseColor(req.body.color);

    if (!productId || !isValidObjectId(productId)) {
      return res.status(400).json({ message: "유효한 상품 ID가 필요합니다." });
    }
    if (quantity === null) {
      return res.status(400).json({ message: "수량은 1 이상의 정수여야 합니다." });
    }

    const product = await Product.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ message: "상품을 찾을 수 없습니다." });
    }
    if (product.stock < 1) {
      return res.status(400).json({ message: "품절된 상품입니다." });
    }

    const resolvedColor = resolveItemColor(product, color);
    if (resolvedColor === null) {
      return res.status(400).json({ message: "유효한 색상을 선택해 주세요." });
    }

    const cart = await getOrCreateCart(userId);
    const idx = findItemIndex(cart, productId, resolvedColor);
    const nextQty =
      idx >= 0 ? cart.items[idx].quantity + quantity : quantity;

    if (nextQty > product.stock) {
      return res.status(400).json({
        message: `재고가 부족합니다. (남은 수량: ${product.stock}개)`,
      });
    }

    if (idx >= 0) {
      cart.items[idx].quantity = nextQty;
      cart.items[idx].unitPrice = product.price;
      cart.items[idx].color = resolvedColor;
    } else {
      cart.items.push({
        product: productId,
        quantity,
        unitPrice: product.price,
        color: resolvedColor,
      });
    }

    await cart.save();
    const populated = await findCartForUserCleaned(userId);
    return res.status(201).json({
      message: "장바구니에 담았습니다.",
      ...formatCartResponse(populated),
    });
  } catch (err) {
    return handleCartError(err, res);
  }
}

/**
 * PATCH /api/cart/items/:itemId — 항목 수량 수정
 * body: { quantity?, color? }
 */
export async function updateCartItem(req, res) {
  const userId = getUserId(req);
  const { itemId } = req.params;

  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }
  if (!isValidObjectId(itemId)) {
    return res.status(400).json({ message: "유효하지 않은 항목 ID입니다." });
  }

  try {
    const quantity =
      req.body.quantity !== undefined
        ? parseQuantity(req.body.quantity, null)
        : undefined;
    const color =
      req.body.color !== undefined ? parseColor(req.body.color) : undefined;

    if (quantity === null) {
      return res.status(400).json({ message: "수량은 1 이상의 정수여야 합니다." });
    }
    if (quantity === undefined && color === undefined) {
      return res.status(400).json({ message: "수정할 필드가 없습니다." });
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: "장바구니를 찾을 수 없습니다." });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "장바구니 항목을 찾을 수 없습니다." });
    }

    const product = await Product.findById(item.product).lean();
    if (!product) {
      return res.status(404).json({ message: "상품을 찾을 수 없습니다." });
    }

    if (quantity !== undefined && quantity > product.stock) {
      return res.status(400).json({
        message: `재고가 부족합니다. (남은 수량: ${product.stock}개)`,
      });
    }

    if (quantity !== undefined) {
      item.quantity = quantity;
      item.unitPrice = product.price;
    }
    if (color !== undefined) {
      const resolvedColor = resolveItemColor(product, color);
      if (resolvedColor === null) {
        return res.status(400).json({ message: "유효한 색상을 선택해 주세요." });
      }
      item.color = resolvedColor;
    }

    await cart.save();
    const populated = await findCartForUserCleaned(userId);
    return res.json({
      message: "장바구니 항목을 수정했습니다.",
      ...formatCartResponse(populated),
    });
  } catch (err) {
    return handleCartError(err, res);
  }
}

/**
 * DELETE /api/cart/items/:itemId — 항목 삭제
 */
export async function removeCartItem(req, res) {
  const userId = getUserId(req);
  const { itemId } = req.params;

  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }
  if (!isValidObjectId(itemId)) {
    return res.status(400).json({ message: "유효하지 않은 항목 ID입니다." });
  }

  try {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: "장바구니를 찾을 수 없습니다." });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "장바구니 항목을 찾을 수 없습니다." });
    }

    cart.items.pull(itemId);
    await cart.save();

    const populated = await findCartForUserCleaned(userId);
    return res.json({
      message: "장바구니에서 삭제했습니다.",
      ...formatCartResponse(populated),
    });
  } catch (err) {
    return handleCartError(err, res);
  }
}

/**
 * DELETE /api/cart — 장바구니 비우기
 */
export async function clearCart(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "로그인이 필요합니다." });
  }

  try {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.json({
        message: "장바구니가 비어 있습니다.",
        cart: { user: userId, items: [] },
      });
    }

    cart.items = [];
    await cart.save();

    const populated = await findCartForUserCleaned(userId);
    return res.json({
      message: "장바구니를 비웠습니다.",
      ...formatCartResponse(populated),
    });
  } catch (err) {
    return handleCartError(err, res);
  }
}
