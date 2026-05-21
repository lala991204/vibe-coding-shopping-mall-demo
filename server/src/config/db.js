import mongoose from "mongoose";

/**
 * @param {string} uri
 */
export async function connectDb(uri) {
  await mongoose.connect(uri);
  const { host, name } = mongoose.connection;
  console.log(`MongoDB 연결 성공 (${name})`);
  return mongoose.connection;
}
