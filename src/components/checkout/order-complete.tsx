"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/context/CartContext";
import {
  checkoutMessages,
  type CheckoutMessages,
} from "@/lib/i18n/checkout.i18n";

/**
 * Return page of the Crafter-hosted checkout (LLC stores). The return is only a hint for the screen:
 * orders are fulfilled by Crafter from the payment confirmation, never from this page.
 */
export default function OrderComplete() {
  const { clearCart } = useCart();
  const [t, setT] = useState<CheckoutMessages | null>(null);

  useEffect(() => {
    setT(checkoutMessages());
    clearCart();
  }, []);

  if (!t) return null;
  return (
    <div className="container mx-auto max-w-xl px-4 py-16 text-center">
      <CheckCircle2
        className="mx-auto mb-4 h-14 w-14 text-green-500"
        aria-hidden="true"
      />
      <h1 className="mb-2 text-2xl font-semibold">{t.completeTitle}</h1>
      <p className="mb-8 text-muted-foreground" role="status">
        {t.completeBody}
      </p>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild>
          <Link href="/chest">{t.goToChest}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/store">{t.backToStore}</Link>
        </Button>
      </div>
    </div>
  );
}
