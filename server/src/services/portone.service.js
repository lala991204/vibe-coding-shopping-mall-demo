const PORTONE_TOKEN_URL = "https://api.iamport.kr/users/getToken";
const PORTONE_PAYMENT_URL = "https://api.iamport.kr/payments";

/** @type {{ token: string | null, expiresAt: number }} */
let tokenCache = { token: null, expiresAt: 0 };

export class PortoneError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=400]
   * @param {string} [code]
   */
  constructor(message, statusCode = 400, code) {
    super(message);
    this.name = "PortoneError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/** @param {unknown} err */
export function isPortonePaymentNotFoundError(err) {
  if (!(err instanceof PortoneError)) return false;
  return (
    err.code === "PAYMENT_NOT_FOUND" ||
    /존재하지 않는 결제|payment not found/i.test(err.message)
  );
}

function getApiCredentials() {
  const imp_key = String(process.env.PORTONE_API_KEY ?? "").trim();
  const imp_secret = String(process.env.PORTONE_API_SECRET ?? "").trim();
  if (!imp_key || !imp_secret) {
    throw new PortoneError(
      "Portone REST API 키가 설정되지 않았습니다. (PORTONE_API_KEY, PORTONE_API_SECRET)",
      500,
    );
  }
  return { imp_key, imp_secret };
}

async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const { imp_key, imp_secret } = getApiCredentials();
  const res = await fetch(PORTONE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imp_key, imp_secret }),
  });

  const data = await res.json();
  if (!res.ok || data.code !== 0) {
    throw new PortoneError(
      data.message ?? "Portone 인증 토큰을 발급하지 못했습니다.",
      502,
    );
  }

  const expiredAt = Number(data.response?.expired_at ?? 0);
  tokenCache = {
    token: data.response.access_token,
    expiresAt: expiredAt > 1e12 ? expiredAt - 60_000 : expiredAt * 1000 - 60_000,
  };

  return tokenCache.token;
}

/**
 * @param {string} impUid
 */
export async function fetchPortonePayment(impUid) {
  const token = await getAccessToken();
  const res = await fetch(`${PORTONE_PAYMENT_URL}/${encodeURIComponent(impUid)}`, {
    headers: { Authorization: token },
  });

  const data = await res.json();
  if (!res.ok || data.code !== 0) {
    const msg = data.message ?? "결제 정보를 조회하지 못했습니다.";
    const notFound = /존재하지 않는 결제|payment not found/i.test(msg);
    throw new PortoneError(
      msg,
      notFound ? 404 : 400,
      notFound ? "PAYMENT_NOT_FOUND" : undefined,
    );
  }

  return data.response;
}

/**
 * imp_uid 조회 실패 시 merchant_uid로 결제 내역 조회
 * @param {string} merchantUid
 * @param {string} [status='paid']
 */
export async function fetchPortonePaymentByMerchantUid(
  merchantUid,
  status = "paid",
) {
  const uid = String(merchantUid ?? "").trim();
  if (!uid) {
    throw new PortoneError("merchant_uid가 필요합니다.");
  }

  const token = await getAccessToken();
  const res = await fetch(
    `${PORTONE_PAYMENT_URL}/find/${encodeURIComponent(uid)}/${encodeURIComponent(status)}`,
    { headers: { Authorization: token } },
  );

  const data = await res.json();
  if (!res.ok || data.code !== 0) {
    const msg = data.message ?? "결제 정보를 조회하지 못했습니다.";
    const notFound = /존재하지 않는 결제|payment not found/i.test(msg);
    throw new PortoneError(
      msg,
      notFound ? 404 : 400,
      notFound ? "PAYMENT_NOT_FOUND" : undefined,
    );
  }

  return data.response;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * @param {string} impUid
 * @param {string} paymentMethod
 * @param {string} [merchantUid]
 */
async function fetchPortonePaymentWithRetry(
  impUid,
  paymentMethod,
  merchantUid = "",
) {
  const maxAttempts = 12;
  const delayMs = 500;
  const isBankTransfer = paymentMethod === "bank_transfer";
  const findStatus = isBankTransfer ? "ready" : "paid";
  let last = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      last = await fetchPortonePayment(impUid);
    } catch (err) {
      const canRetry =
        isPortonePaymentNotFoundError(err) && attempt < maxAttempts - 1;
      if (canRetry) {
        await sleep(delayMs);
        continue;
      }

      const muid = String(merchantUid ?? "").trim();
      if (isPortonePaymentNotFoundError(err) && muid) {
        try {
          last = await fetchPortonePaymentByMerchantUid(muid, findStatus);
          if (!isBankTransfer && String(last?.status ?? "") !== "paid") {
            last = await fetchPortonePaymentByMerchantUid(muid, "paid");
          }
          break;
        } catch (findErr) {
          if (!isPortonePaymentNotFoundError(findErr)) {
            console.error(
              `[Portone] merchant_uid=${muid} 조회:`,
              findErr instanceof Error ? findErr.message : findErr,
            );
          }
        }
      }

      throw err;
    }

    const status = String(last.status ?? "").trim();
    if (isBankTransfer) {
      if (["ready", "paid"].includes(status)) return last;
    } else if (status === "paid") {
      return last;
    }

    if (attempt < maxAttempts - 1) {
      await sleep(delayMs);
    }
  }

  return last;
}

/**
 * imp_uid·금액·상태만 검증 (merchant_uid·영수증 이메일 불일치 허용)
 */
export async function verifyPortonePayment({
  impUid,
  merchantUid = "",
  expectedAmount,
  paymentMethod,
}) {
  const payment = await fetchPortonePaymentWithRetry(
    impUid,
    paymentMethod,
    merchantUid,
  );
  const buyerEmail = String(payment.buyer_email ?? "").trim() || undefined;
  const resolvedMerchantUid =
    String(payment.merchant_uid ?? "").trim() ||
    String(merchantUid ?? "").trim() ||
    undefined;

  const paidAmount = Number(payment.amount);
  if (!Number.isFinite(paidAmount) || paidAmount !== expectedAmount) {
    console.error(
      `[Portone] 금액 불일치 imp_uid=${impUid} expected=${expectedAmount} actual=${paidAmount}`,
    );
    throw new PortoneError("결제 금액이 주문 금액과 일치하지 않습니다.");
  }

  const status = String(payment.status ?? "").trim();
  const isBankTransfer = paymentMethod === "bank_transfer";

  if (isBankTransfer) {
    if (!["ready", "paid"].includes(status)) {
      throw new PortoneError("가상계좌 발급·입금 상태를 확인할 수 없습니다.");
    }
    return {
      paid: status === "paid",
      portoneStatus: status,
      paidAmount,
      buyerEmail,
      merchantUid: resolvedMerchantUid,
    };
  }

  if (status !== "paid") {
    throw new PortoneError(
      "결제 확인이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.",
    );
  }

  return {
    paid: true,
    portoneStatus: status,
    paidAmount,
    buyerEmail,
    merchantUid: resolvedMerchantUid,
  };
}

export async function cancelPortonePayment(impUid, options = {}) {
  const token = await getAccessToken();
  const body = {
    imp_uid: impUid,
    reason: options.reason ?? "주문 처리 실패로 자동 취소",
  };
  if (options.amount != null) {
    body.amount = options.amount;
  }

  const res = await fetch(`${PORTONE_PAYMENT_URL}/cancel`, {
    method: "POST",
    headers: {
      Authorization: token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok || data.code !== 0) {
    throw new PortoneError(
      data.message ?? "결제 취소에 실패했습니다.",
      502,
    );
  }

  return data.response;
}

export async function rollbackPortonePayment(impUid, amount, paymentVerified) {
  if (!impUid || !paymentVerified?.paid) return false;
  try {
    await cancelPortonePayment(impUid, {
      amount,
      reason: "주문 생성 실패 자동 취소",
    });
    return true;
  } catch (err) {
    console.error("[Portone] 결제 자동 취소 실패:", impUid, err);
    return false;
  }
}
