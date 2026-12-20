import crypto from "crypto";

const PAYSTACK_BASE = "https://api.paystack.co";

function getSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }
  return key;
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null
): boolean {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest("hex");
  return hash === signature;
}

async function paystackRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  const json = (await res.json()) as {
    status: boolean;
    message?: string;
    data?: T;
  };
  if (!res.ok || !json.status) {
    throw new Error(json.message || `Paystack HTTP ${res.status}`);
  }
  return json.data as T;
}

export interface PaystackBank {
  name: string;
  code: string;
}

export async function listNigerianBanks(): Promise<PaystackBank[]> {
  return paystackRequest<PaystackBank[]>("/bank?country=nigeria&perPage=100");
}

export async function createPaystackSubaccount(params: {
  businessName: string;
  settlementBank: string;
  accountNumber: string;
  percentageCharge?: number;
}): Promise<{ subaccount_code: string }> {
  return paystackRequest<{ subaccount_code: string }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: params.businessName,
      settlement_bank: params.settlementBank,
      account_number: params.accountNumber,
      percentage_charge: params.percentageCharge ?? 0,
    }),
  });
}

export async function initializePaystackTransaction(params: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  subaccountCode?: string | null;
  metadata: Record<string, unknown>;
}): Promise<{ authorization_url: string; access_code: string; reference: string }> {
  return paystackRequest<{
    authorization_url: string;
    access_code: string;
    reference: string;
  }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amountNaira * 100), // kobo
      reference: params.reference,
      callback_url: params.callbackUrl,
      ...(params.subaccountCode ? { subaccount: params.subaccountCode } : {}),
      metadata: params.metadata,
    }),
  });
}
