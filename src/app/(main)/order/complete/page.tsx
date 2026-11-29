import OrderComplete from "@/components/checkout/order-complete";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order complete",
  robots: { index: false },
};

/** Success return URL of the Crafter-hosted checkout: `<store domain>/order/complete` */
export default function OrderCompletePage() {
  return <OrderComplete />;
}
