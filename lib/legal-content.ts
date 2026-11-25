import { site } from "./site.ts";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

export const LEGAL_DATA_URL = "/legales#datos-personales";
export const LEGAL_REVIEW_STATUS = "pendiente de revisión legal final";
export const LEGAL_UPDATED_ON = "25 de noviembre de 2026";

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: "garantia",
    title: "Garantía por funcionamiento",
    paragraphs: [
      "Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo.",
      `Para hacerla efectiva, escríbenos por WhatsApp al ${site.whatsappDisplay} con el número de pedido, una descripción de la falla y, si es posible, una foto o video del reloj.`,
      "La garantía se evalúa una vez recibido el producto y revisado por el negocio. El cambio por la misma referencia queda sujeto a disponibilidad; si no hay unidades de esa referencia, podremos ofrecer otra opción con ajuste de diferencia.",
      "Esta garantía no limita los derechos irrenunciables del consumidor contemplados en la Ley 1480/2011.",
    ],
  },
  {
    id: "terminos",
    title: "Términos y condiciones",
    paragraphs: [
      `Estos términos regulan la compra de relojes en ${site.name}. Al confirmar un pedido aceptas que la venta se rige por lo informado en el catálogo, el detalle del producto y estas condiciones.`,
      "Los precios se muestran en pesos colombianos (COP). La disponibilidad se gestiona por color o variante: un producto puede estar publicado mientras alguna de sus variantes esté agotada.",
      "Al confirmar el pedido validamos el stock en el servidor y recalculamos los precios y el total desde nuestra base de datos. Si el precio o la disponibilidad cambiaron después de agregar el producto al carrito, te informaremos antes de continuar.",
      "El pago se verifica de forma manual. La tienda no recibe ni almacena datos de tarjetas de crédito o débito; la información de entrega se usa únicamente para gestionar el pedido.",
      "Las formas de entrega son: recogida en el local sin costo; domicilio en Chinchiná sin costo, en Manizales con un costo de $6.000 y en Villamaría con un costo de $5.000; para otras ciudades se usa Interrapidísimo y el costo se confirma con el negocio antes del envío.",
      "El pedido permanece pendiente de pago durante 3 horas. Vencido ese plazo, el negocio podrá cancelarlo y reponer el stock de la variante correspondiente.",
      "La forma de entrega elegida en el checkout no se modifica después de confirmar el pedido. Las novedades sobre entrega y, cuando aplique, el número de guía se informan por WhatsApp.",
      "Para cualquier cambio, cancelación o solicitud relacionada con tu pedido, comunícate con nosotros por WhatsApp al " +
        site.whatsappDisplay +
        ". La garantía y las devoluciones se rigen por las secciones correspondientes de esta página.",
    ],
  },
  {
    id: "datos-personales",
    title: "Tratamiento de datos personales",
    paragraphs: [
      `Responsable del tratamiento: ${site.name}. Puedes contactarnos para asuntos de datos personales por WhatsApp al ${site.whatsappDisplay}.`,
      "En el checkout recogemos nombre, número de celular, correo electrónico cuando lo ingresa voluntariamente, dirección y ciudad o departamento cuando la entrega lo requiere, observaciones y la aceptación de esta política. También podemos registrar de forma transitoria la dirección IP y conservar solo un hash con fines de seguridad y prevención de abuso.",
      "Usamos estos datos para gestionar el pedido, validar la entrega, enviar la confirmación y las novedades por WhatsApp, enviar un correo de respaldo al administrador de la tienda y cumplir obligaciones legales. No vendemos ni compartimos los datos para publicidad.",
      "El tratamiento se apoya en tu consentimiento y en la ejecución del contrato de compra. Solo se entregan datos a terceros cuando es necesario para la entrega, como la transportadora en los envíos por Interrapidísimo, o cuando la ley lo exige.",
      "La tienda no solicita ni almacena datos de tarjetas. Conservamos la información mientras sea necesaria para gestionar el pedido, atender solicitudes y cumplir obligaciones legales; después la eliminamos o anonimizamos.",
      "Conforme a la Ley 1581/2012, puedes conocer, actualizar, rectificar y solicitar copia de tus datos, revocar el consentimiento y pedir su supresión cuando sea procedente. Para ejercer estos derechos, escribe al número de WhatsApp indicado con el asunto “Datos personales”.",
    ],
  },
  {
    id: "devoluciones",
    title: "Política de devoluciones",
    paragraphs: [
      "Si el reloj presenta una falla de funcionamiento, la solicitud se atiende por la garantía descrita en esta página: cambio por la misma referencia o ajuste de diferencia, sin devolución del valor completo.",
      "Si deseas ejercer el derecho de retracto u otro derecho amparado por la Ley 1480/2011, escríbenos por WhatsApp al " +
        site.whatsappDisplay +
        " con el número de pedido y el motivo dentro de los plazos que establece la ley. Revisaremos la solicitud conforme a la normativa vigente.",
      "Para revisar una devolución, el producto debe conservar sus accesorios y empaque, salvo que la falla o la ley indiquen lo contrario. El negocio confirmará por el mismo canal la ruta de entrega o recogida y cualquier condición aplicable.",
      "Fuera de la garantía y de los derechos legales del consumidor, no se aceptan devoluciones por cambio de preferencia. Toda solicitud se responde por WhatsApp y su respuesta incluirá la decisión y las siguientes acciones.",
    ],
  },
];
