/**
 * Razorpay Checkout loader.
 *
 * The Checkout script isn't bundled — we inject it once, cache the promise
 * and then call `new window.Razorpay(options).open()`. Downstream callers
 * receive a promise that resolves with the verified server response or
 * rejects with a checkout-cancelled / server-error reason.
 */

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loader = null;

export function loadRazorpay() {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));
  if (window.Razorpay) return Promise.resolve(true);
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      loader = null;
      reject(new Error("Failed to load Razorpay Checkout"));
    };
    document.body.appendChild(s);
  });
  return loader;
}

/**
 * Open Razorpay Checkout with the given order + prefill.
 * Resolves with the client-side handler payload on success.
 */
export function openCheckout({ keyId, order, prefill, name, description, theme = "#E77817" }) {
  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name,
      description,
      prefill,
      theme: { color: theme },
      modal: {
        ondismiss: () => reject(new Error("cancelled")),
        confirm_close: true,
      },
      handler: (response) => resolve(response),
    };
    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", (resp) => reject(new Error(resp?.error?.description || "Payment failed")));
    rzp.open();
  });
}
