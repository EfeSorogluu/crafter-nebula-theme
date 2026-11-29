/** Texts for the hosted checkout flow (LLC stores). Turkish is used when the page language is Turkish. */
const messages = {
  en: {
    payByCard: "Checkout",
    redirecting: "Redirecting to checkout…",
    checkoutFailed: "Checkout could not be started. Please try again.",
    signInToCheckout: "Sign in to checkout",
    secureNote:
      "Payment, tax and currency are handled on the secure Crafter checkout.",
    completeTitle: "Thank you for your order",
    completeBody:
      "Your payment was received. Purchased items are delivered to your chest shortly.",
    goToChest: "Go to my chest",
    backToStore: "Back to store",
  },
  tr: {
    payByCard: "Ödemeye geç",
    redirecting: "Ödeme sayfasına yönlendiriliyor…",
    checkoutFailed: "Ödeme başlatılamadı. Lütfen tekrar deneyin.",
    signInToCheckout: "Ödeme için giriş yapın",
    secureNote:
      "Ödeme, vergi ve para birimi güvenli Crafter ödeme sayfasında işlenir.",
    completeTitle: "Siparişiniz için teşekkürler",
    completeBody:
      "Ödemeniz alındı. Satın aldığınız ürünler kısa süre içinde sandığınıza teslim edilir.",
    goToChest: "Sandığıma git",
    backToStore: "Mağazaya dön",
  },
} as const;

export type CheckoutMessages = { [K in keyof (typeof messages)["en"]]: string };

export function checkoutMessages(): CheckoutMessages {
  const lang =
    typeof document !== "undefined"
      ? document.documentElement.lang || navigator.language || ""
      : "";
  return lang.toLowerCase().startsWith("tr") ? messages.tr : messages.en;
}
