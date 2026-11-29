import { redirect } from "next/navigation";

/** Cancel return URL of the Crafter-hosted checkout: the cart lives in the navbar, so go back to the store. */
export default function CartPage() {
  redirect("/store");
}
