import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { User } from "../models/User.js";

/** 매출·판매 집계에 포함할 주문 */
const REVENUE_ORDER_MATCH = {
  status: { $nin: ["cancelled", "refunded"] },
  "payment.status": { $ne: "failed" },
};

const LOW_STOCK_THRESHOLD = 5;

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, delta) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function calcTrendPct(current, previous) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

async function sumRevenue(match) {
  const [row] = await Order.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$pricing.totalAmount" } } },
  ]);
  return row?.total ?? 0;
}

async function countOrders(match) {
  return Order.countDocuments(match);
}

async function countNewCustomers(from, to) {
  return User.countDocuments({
    user_type: "customer",
    createdAt: { $gte: from, $lt: to },
  });
}

async function countLowStock() {
  return Product.countDocuments({ stock: { $lte: LOW_STOCK_THRESHOLD } });
}

async function getMonthlySales(months = 12) {
  const now = new Date();
  const rangeStart = addMonths(startOfMonth(now), -(months - 1));

  const rows = await Order.aggregate([
    {
      $match: {
        ...REVENUE_ORDER_MATCH,
        createdAt: { $gte: rangeStart },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        revenue: { $sum: "$pricing.totalAmount" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const byKey = new Map(
    rows.map((r) => [
      `${r._id.year}-${r._id.month}`,
      r.revenue,
    ]),
  );

  const result = [];
  for (let i = 0; i < months; i += 1) {
    const d = addMonths(rangeStart, i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    result.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: `${d.getMonth() + 1}월`,
      revenue: byKey.get(key) ?? 0,
    });
  }
  return result;
}

async function getPopularProducts(limit = 5) {
  return Order.aggregate([
    { $match: REVENUE_ORDER_MATCH },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        image: { $first: "$items.image" },
        sold: { $sum: "$items.quantity" },
        revenue: { $sum: "$items.lineTotal" },
      },
    },
    { $sort: { sold: -1, revenue: -1 } },
    { $limit: limit },
  ]);
}

/** GET /api/admin/dashboard */
export async function getAdminDashboard(req, res) {
  try {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const nextMonthStart = addMonths(thisMonthStart, 1);
    const lastMonthStart = addMonths(thisMonthStart, -1);

    const thisMonthOrderMatch = {
      ...REVENUE_ORDER_MATCH,
      createdAt: { $gte: thisMonthStart, $lt: nextMonthStart },
    };
    const lastMonthOrderMatch = {
      ...REVENUE_ORDER_MATCH,
      createdAt: { $gte: lastMonthStart, $lt: thisMonthStart },
    };

    const [
      totalSales,
      lastMonthSales,
      orderCount,
      lastMonthOrderCount,
      newCustomers,
      lastMonthNewCustomers,
      lowStockCount,
      monthlySales,
      popularProducts,
      recentOrders,
    ] = await Promise.all([
      sumRevenue(thisMonthOrderMatch),
      sumRevenue(lastMonthOrderMatch),
      countOrders(thisMonthOrderMatch),
      countOrders(lastMonthOrderMatch),
      countNewCustomers(thisMonthStart, nextMonthStart),
      countNewCustomers(lastMonthStart, thisMonthStart),
      countLowStock(),
      getMonthlySales(12),
      getPopularProducts(5),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("user", "name email")
        .lean(),
    ]);

    const salesTrendPct = calcTrendPct(totalSales, lastMonthSales);
    const ordersTrendPct = calcTrendPct(orderCount, lastMonthOrderCount);
    const customersTrendPct = calcTrendPct(newCustomers, lastMonthNewCustomers);

    return res.json({
      stats: {
        totalSales,
        salesTrendPct,
        orderCount,
        ordersTrendPct,
        newCustomers,
        customersTrendPct,
        lowStockCount,
      },
      monthlySales,
      popularProducts: popularProducts.map((p, index) => ({
        rank: index + 1,
        productId: String(p._id),
        name: p.name,
        image: p.image,
        sold: p.sold,
        revenue: p.revenue,
      })),
      recentOrders: recentOrders.map((o) => ({
        _id: String(o._id),
        orderNo: o.orderNo,
        status: o.status,
        totalAmount: o.pricing?.totalAmount ?? 0,
        createdAt: o.createdAt,
        customerName:
          o.user && typeof o.user === "object" ? o.user.name : "—",
        customerEmail:
          o.user && typeof o.user === "object" ? o.user.email : "",
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "대시보드 데이터를 불러오지 못했습니다." });
  }
}
