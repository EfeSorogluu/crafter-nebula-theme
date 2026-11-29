"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { crafter, formatMoney } from "@/lib/crafter";
import { checkoutMessages } from "@/lib/i18n/checkout.i18n";

/** Card payment session returned by `/payment/initiate` when the seller is Crafter Technologies LLC. */
export interface CardPaymentSession {
  paymentId: string;
  clientSecret: string;
  publishableKey: string | null;
  amount: number;
  currency: string;
}

type StripeGlobal = (key: string) => any;

let stripeJs: Promise<StripeGlobal> | null = null;

/** Loads Stripe.js from js.stripe.com once, only when an LLC payment session arrives. */
function loadStripeJs(): Promise<StripeGlobal> {
  if (!stripeJs) {
    stripeJs = new Promise((resolve, reject) => {
      const existing = (window as any).Stripe;
      if (existing) return resolve(existing);
      const script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/";
      script.onload = () => resolve((window as any).Stripe);
      script.onerror = () => {
        stripeJs = null;
        reject(new Error("Could not load Stripe.js"));
      };
      document.head.appendChild(script);
    });
  }
  return stripeJs;
}

const RESULT_TEXT: Record<string, { en: string; tr: string }> = {
  success: {
    en: "Payment received, your balance was updated.",
    tr: "Ödeme alındı, bakiyeniz güncellendi.",
  },
  processing: {
    en: "Payment received, it is being processed.",
    tr: "Ödeme alındı, işleniyor.",
  },
  pending: {
    en: "Payment confirmation may take a few minutes.",
    tr: "Ödeme onayı birkaç dakika sürebilir.",
  },
  failed: { en: "Payment could not be collected.", tr: "Ödeme alınamadı." },
};

/**
 * Card form for LLC stores (CrafterPayments). Card data goes straight to the payment processor; the theme
 * never sees it. The final state is read from Crafter (`payments.waitForResult`), never from the browser.
 */
export default function CardPayment({
  session,
  onDone,
}: {
  session: CardPaymentSession;
  onDone?: (outcome: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stripeRef = useRef<{ stripe: any; elements: any } | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const tr = checkoutMessages().payByCard !== "Checkout";

  useEffect(() => {
    let cancelled = false;
    if (!session.publishableKey) {
      setError(checkoutMessages().checkoutFailed);
      return;
    }
    loadStripeJs()
      .then((Stripe) => {
        if (cancelled || !mountRef.current) return;
        const stripe = Stripe(session.publishableKey as string);
        const elements = stripe.elements({
          clientSecret: session.clientSecret,
        });
        elements.create("payment", { layout: "tabs" }).mount(mountRef.current);
        stripeRef.current = { stripe, elements };
        setReady(true);
      })
      .catch(() => !cancelled && setError(checkoutMessages().checkoutFailed));
    return () => {
      cancelled = true;
    };
  }, [session.clientSecret, session.publishableKey]);

  const pay = async () => {
    if (!stripeRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.set("stripe_payment_id", session.paymentId);
      const { error: stripeError } =
        await stripeRef.current.stripe.confirmPayment({
          elements: stripeRef.current.elements,
          redirect: "if_required",
          confirmParams: { return_url: returnUrl.toString() },
        });
      if (stripeError) {
        // The form shows missing fields itself; declines and similar errors are shown here and can be retried
        if (stripeError.type !== "validation_error")
          setError(stripeError.message ?? null);
        return;
      }
      const status = await crafter().payments.waitForResult(session.paymentId);
      setResult(status.outcome);
      onDone?.(status.outcome);
    } catch {
      setError(checkoutMessages().checkoutFailed);
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const text = RESULT_TEXT[result] ?? RESULT_TEXT.pending;
    return (
      <p className="p-6 text-center" role="status">
        {tr ? text.tr : text.en}
      </p>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-muted-foreground">
        {formatMoney(session.amount, session.currency)}
      </p>
      <div ref={mountRef} />
      <Button className="w-full" onClick={pay} disabled={!ready || busy}>
        {busy ? "…" : checkoutMessages().payByCard}
      </Button>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
