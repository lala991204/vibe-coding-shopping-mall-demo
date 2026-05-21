/** @param {import("mongoose").Document | Record<string, unknown>} doc */
export function toPublicUser(doc) {
  const o = doc.toObject ? doc.toObject() : { ...doc };
  delete o.password;
  return o;
}
