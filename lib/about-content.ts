import { site } from "./site.ts";
import { buildWhatsAppUrl } from "./whatsapp/order-message.ts";

export const ABOUT_IMAGE = "/images/QuienesSomos.jpeg";
export const ABOUT_IMAGE_ALT = "Fachada de Relojería EE en Chinchiná, Caldas";
export const ABOUT_WHATSAPP_MESSAGE = "Hola, quiero información sobre Relojería EE";
export const ABOUT_WHATSAPP_URL = buildWhatsAppUrl(site.whatsapp, ABOUT_WHATSAPP_MESSAGE);

export const ABOUT_DELIVERY_ITEMS = [
  {
    title: "Recogida en el local",
    detail: "Gratis. Puedes recoger tu pedido en nuestra bodega de Chinchiná.",
  },
  {
    title: "Domicilio",
    detail: "Chinchiná gratis; Manizales $6.000; Villamaría $5.000.",
  },
  {
    title: "Otras ciudades",
    detail: "Envío por Interrapidísimo con costo por confirmar con el negocio.",
  },
] as const;
