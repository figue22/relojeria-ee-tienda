import { notFound } from "next/navigation";
import { OrderConfirmationClient } from "@/components/order/OrderConfirmationClient";
import { getOrderWhatsAppUrl } from "@/lib/orders/get-order-whatsapp";

export default async function OrderConfirmationPage({
  params,
}: {
  params: { id: string };
}) {
  const orderId = params.id;
  if (!orderId) notFound();

  const whatsappUrl = await getOrderWhatsAppUrl(orderId);
  if (!whatsappUrl) {
    notFound();
  }

  return <OrderConfirmationClient orderId={orderId} whatsappUrl={whatsappUrl} />;
}
