import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export default function CheckoutPage() {
  return (
    <section className="checkout-page">
      <h1 className="cart-title">Checkout</h1>
      <CheckoutForm />
    </section>
  );
}
