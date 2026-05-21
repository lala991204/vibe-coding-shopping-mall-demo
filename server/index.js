import "dotenv/config";
import dns from "node:dns";
import { createApp } from "./src/app.js";
import { connectDb } from "./src/config/db.js";
import { Order } from "./src/models/Order.js";
import { getMongoUriHostLabel } from "./src/config/mongoUri.js";

const dnsRaw = process.env.DNS_SERVERS;
if (dnsRaw) {
  const servers = dnsRaw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (servers.length > 0) {
    dns.setServers(servers);
    // console.log(`DNS 서버 적용: ${servers.join(", ")}`);
  }
}

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopping-mall';

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI. Copy .env.example to .env and set MONGODB_URI.");
  process.exit(1);
}

const app = createApp();
const httpHost = process.env.SERVER_HOST ?? "localhost";
const mongoHostLabel = getMongoUriHostLabel(MONGODB_URI);

async function main() {
  await connectDb(MONGODB_URI);
  const migrated = await Order.updateMany(
    { status: "review_completed" },
    { $set: { status: "delivered" } },
  );
  if (migrated.modifiedCount > 0) {
    console.log(
      `주문 상태 마이그레이션: review_completed → delivered (${migrated.modifiedCount}건)`,
    );
  }

  const reviewImageMigrated = await Order.updateMany(
    {
      "review.image": { $type: "string", $nin: ["", null] },
      $or: [{ "review.images": { $exists: false } }, { "review.images": { $size: 0 } }],
    },
    [
      {
        $set: {
          "review.images": ["$review.image"],
        },
      },
      { $unset: "review.image" },
    ],
  );
  if (reviewImageMigrated.modifiedCount > 0) {
    console.log(
      `리뷰 이미지 마이그레이션: image → images (${reviewImageMigrated.modifiedCount}건)`,
    );
  }
  app.listen(PORT, () => {
    const base = `http://${httpHost}:${PORT}`;
    console.log(`서버 ${base}`);
    console.log(`${mongoHostLabel}`);
    console.log(`회원가입 API: POST ${base}/api/users`);
    console.log(`로그인 API: POST ${base}/api/auth/login (JWT 발급)`);
    console.log(`내 정보 API: GET ${base}/api/auth/me | GET ${base}/api/users/me (Bearer 토큰)`);
    console.log(`상품 API: GET ${base}/api/products | GET ${base}/api/products/:id`);
    console.log(`상품 API (관리자): POST/PATCH/DELETE ${base}/api/products (Bearer admin)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
