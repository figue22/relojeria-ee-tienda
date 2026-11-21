import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartPersistenceNotice } from "@/components/cart/CartPersistenceNotice";

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <CartProvider>
      <div className="site-shell">
        <Header />
        <CartPersistenceNotice />
        <main className="site-main">{children}</main>
        <Footer />
      </div>
    </CartProvider>
  );
}
