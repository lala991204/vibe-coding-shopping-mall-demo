import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";
import { toPublicUser } from "../utils/publicUser.js";

const REVENUE_ORDER_MATCH = {
  status: { $nin: ["cancelled", "refunded"] },
  "payment.status": { $ne: "failed" },
};

const SALT_ROUNDS = 10;

/**
 * 평문 비밀번호를 bcrypt로 단방향 해시합니다. (복호화 불가, DB에는 이 값만 저장)
 * @param {string} plain
 */
async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function createUser(req, res) {
  try {
    const { email, name, password, user_type, address, marketingOptIn } =
      req.body;
    if (!email || !name || !password) {
      return res
        .status(400)
        .json({ message: "email, name, password are required" });
    }
    const passwordHash = await hashPassword(password);
    const addr =
      typeof address === "string" && address.trim() !== ""
        ? address.trim()
        : "";
    const m = Boolean(marketingOptIn);
    const user = await User.create({
      email,
      name,
      password: passwordHash,
      user_type,
      address: addr,
      marketingOptIn: m,
      consentAgreedAt: new Date(),
    });
    res.status(201).json(toPublicUser(user));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function listUsers(_req, res) {
  try {
    const users = await User.find().sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
}

/** GET /api/admin/customers — 고객 목록 (주문 집계 포함) */
export async function listCustomersAdmin(req, res) {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(String(req.query.limit ?? "20"), 10) || 20),
    );
    const search = String(req.query.search ?? "").trim();

    const filter = { user_type: "customer" };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    let statsMap = new Map();

    if (userIds.length > 0) {
      const orderStats = await Order.aggregate([
        {
          $match: {
            user: { $in: userIds },
            ...REVENUE_ORDER_MATCH,
          },
        },
        {
          $group: {
            _id: "$user",
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$pricing.totalAmount" },
          },
        },
      ]);
      statsMap = new Map(
        orderStats.map((row) => [String(row._id), row]),
      );
    }

    const customers = users.map((user) => {
      const stats = statsMap.get(String(user._id));
      return {
        ...toPublicUser(user),
        orderCount: stats?.orderCount ?? 0,
        totalSpent: stats?.totalSpent ?? 0,
      };
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return res.json({
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "고객 목록을 불러오지 못했습니다." });
  }
}

export async function getUserById(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  try {
    const user = await User.findById(id).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function updateUser(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  try {
    const { email, name, password, user_type, address, marketingOptIn } =
      req.body;
    const update = {};
    if (email !== undefined) update.email = email;
    if (name !== undefined) update.name = name;
    if (user_type !== undefined) update.user_type = user_type;
    if (address !== undefined) {
      update.address =
        typeof address === "string" && address.trim() !== ""
          ? address.trim()
          : "";
    }
    if (marketingOptIn !== undefined) {
      update.marketingOptIn = Boolean(marketingOptIn);
    }
    if (password !== undefined && password !== "") {
      update.password = await hashPassword(password);
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }
    const user = await User.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already in use" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function deleteUser(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  try {
    const user = await User.findByIdAndDelete(id).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
}
