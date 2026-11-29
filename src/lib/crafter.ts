"use client";

import { Crafter, type BalanceTopUpPolicy } from "@crafter-cms/sdk";
import { BACKEND_URL, WEBSITE_ID } from "./constants/base";

/**
 * Crafter SDK v2 client in direct (headless) mode. The theme keeps its session token in
 * localStorage under "accessToken", so the SDK reads and writes the same key.
 */
let client: Crafter | null = null;

export function crafter(): Crafter {
  if (!client) {
    const websiteId =
      WEBSITE_ID ||
      (typeof window !== "undefined"
        ? localStorage.getItem("websiteId")
        : null) ||
      undefined;
    client = new Crafter({
      mode: "direct",
      websiteId,
      apiBase: BACKEND_URL,
      storageKey: "accessToken",
    });
  }
  // Pick up a token that was set or cleared by the theme's own auth flow
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (token !== client.http.getToken()) {
    if (token) client.http.setToken(token);
    else client.http.clearToken();
  }
  return client;
}

export function websiteIdOf(): string {
  return crafter().config.websiteId || "";
}

/**
 * Seller mode of the store. `llc`: Crafter Technologies LLC is the seller, the cart is paid on the
 * Crafter-hosted checkout (CrafterPayments) and balance is closed-loop. `tr`: the legacy balance flow.
 * Needs a signed-in buyer; falls back to `tr` when the policy cannot be read.
 */
export async function getSellerMode(): Promise<{
  mode: "llc" | "tr";
  policy: BalanceTopUpPolicy | null;
}> {
  try {
    const policy = await crafter().payments.getTopUpPolicy(websiteIdOf());
    return { mode: policy.closedLoop ? "llc" : "tr", policy };
  } catch {
    return { mode: "tr", policy: null };
  }
}

export interface HostedCheckoutLine {
  productId: string;
  quantity: number;
}

/**
 * Creates a hosted checkout session for the signed-in buyer's cart (LLC stores only) and returns its URL.
 * Card form, 3-D Secure, tax and currency are handled by Crafter. After payment the buyer returns to
 * `/order/complete` on the store's primary domain; cancelling returns to `/cart`.
 */
export async function createHostedCheckout(
  items: HostedCheckoutLine[],
  coupon?: string | null,
): Promise<string> {
  const locale =
    typeof document !== "undefined" &&
    /^[a-z]{2}(-[A-Za-z]{2})?$/.test(document.documentElement.lang)
      ? document.documentElement.lang
      : undefined;
  const raw = await crafter().http.post<Record<string, any>>(
    "/payment/checkout-session",
    {
      websiteId: websiteIdOf(),
      items,
      ...(coupon ? { coupon } : {}),
      ...(locale ? { locale } : {}),
    },
  );
  const data =
    raw && typeof raw === "object" && raw.data && typeof raw.data === "object"
      ? raw.data
      : raw;
  if (!data || typeof data.url !== "string" || !data.url) {
    throw new Error("Checkout session has no URL");
  }
  return data.url;
}

/** Store currency (ISO 4217) from the public store info; falls back to the given code. */
export async function getStoreCurrency(fallback = "USD"): Promise<string> {
  try {
    const raw: any = await crafter().website.getInfo();
    const info =
      raw && typeof raw === "object" && "data" in raw ? raw.data : raw;
    return String(info?.currency || fallback).toUpperCase();
  } catch {
    return fallback;
  }
}

export function formatMoney(amount: number, currency: string): string {
  return Crafter.utils.formatMoney(amount, currency);
}
