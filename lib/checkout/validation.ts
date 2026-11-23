import {
  DELIVERY_METHODS,
  LOCAL_DELIVERY_CITIES,
  type DeliverySelection,
  type LocalDeliveryCity,
} from "../delivery.ts";

export type CheckoutFieldErrors = Record<string, string>;

export type CheckoutInput = {
  customerName?: unknown;
  customerPhone?: unknown;
  customerEmail?: unknown;
  observations?: unknown;
  dataConsentAccepted?: unknown;
  deliveryMethod?: unknown;
  localDeliveryCity?: unknown;
  customerAddress?: unknown;
  customerCity?: unknown;
  customerDepartment?: unknown;
};

export type NormalizedCheckout = {
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  observations: string | null;
  dataConsentAccepted: true;
  delivery: DeliverySelection;
  customerAddress: string | null;
  customerCity: string | null;
  customerDepartment: string | null;
};

export type CheckoutValidationResult =
  | { ok: true; value: NormalizedCheckout }
  | { ok: false; fieldErrors: CheckoutFieldErrors };

const LOCAL_CITY_VALUES = new Set<string>(Object.values(LOCAL_DELIVERY_CITIES));

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeColombianPhone(input: unknown): string | null {
  if (input == null) return null;
  const digits = String(input).replace(/\s+/g, "");
  if (!/^3\d{9}$/.test(digits)) return null;
  return digits;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateCheckoutInput(input: CheckoutInput): CheckoutValidationResult {
  const fieldErrors: CheckoutFieldErrors = {};

  const customerName = asTrimmedString(input.customerName);
  if (!customerName) {
    fieldErrors.customerName = "Ingresa tu nombre completo.";
  }

  const customerPhone = normalizeColombianPhone(input.customerPhone);
  if (!customerPhone) {
    fieldErrors.customerPhone = "Ingresa un número de celular válido.";
  }

  const emailRaw = asTrimmedString(input.customerEmail);
  let customerEmail: string | null = null;
  if (emailRaw) {
    if (isValidEmail(emailRaw)) {
      customerEmail = emailRaw;
    } else {
      fieldErrors.customerEmail = "Ingresa un correo electrónico válido.";
    }
  } else {
    customerEmail = null;
  }

  const observationsRaw = asTrimmedString(input.observations);
  let observations: string | null = null;
  if (observationsRaw.length > 300) {
    fieldErrors.observations = "Las observaciones no pueden superar 300 caracteres.";
  } else {
    observations = observationsRaw ? observationsRaw : null;
  }

  if (input.dataConsentAccepted !== true) {
    fieldErrors.dataConsentAccepted = "Debes aceptar la política de tratamiento de datos.";
  }

  const deliveryMethod = asTrimmedString(input.deliveryMethod);
  let delivery: DeliverySelection | null = null;
  let customerAddress: string | null = null;
  let customerCity: string | null = null;
  let customerDepartment: string | null = null;

  if (!deliveryMethod) {
    fieldErrors.deliveryMethod = "Selecciona una forma de entrega.";
  } else if (deliveryMethod === DELIVERY_METHODS.STORE_PICKUP) {
    delivery = { method: DELIVERY_METHODS.STORE_PICKUP };
    customerAddress = null;
    customerCity = null;
    customerDepartment = null;
  } else if (deliveryMethod === DELIVERY_METHODS.LOCAL_DELIVERY) {
    const localCity = asTrimmedString(input.localDeliveryCity);
    if (!localCity || !LOCAL_CITY_VALUES.has(localCity)) {
      fieldErrors.localDeliveryCity = "Selecciona una ciudad válida.";
    }
    const address = asTrimmedString(input.customerAddress);
    if (!address) {
      fieldErrors.customerAddress = "Ingresa la dirección de entrega.";
    } else {
      customerAddress = address;
    }
    if (
      localCity &&
      LOCAL_CITY_VALUES.has(localCity) &&
      address
    ) {
      delivery = {
        method: DELIVERY_METHODS.LOCAL_DELIVERY,
        city: localCity as LocalDeliveryCity,
      };
    }
    customerCity = null;
    customerDepartment = null;
  } else if (deliveryMethod === DELIVERY_METHODS.INTERRAPIDISIMO) {
    const city = asTrimmedString(input.customerCity);
    const department = asTrimmedString(input.customerDepartment);
    const address = asTrimmedString(input.customerAddress);
    if (!city) fieldErrors.customerCity = "Ingresa la ciudad.";
    if (!department) fieldErrors.customerDepartment = "Ingresa el departamento.";
    if (!address) fieldErrors.customerAddress = "Ingresa la dirección de entrega.";
    if (city && department && address) {
      delivery = { method: DELIVERY_METHODS.INTERRAPIDISIMO };
      customerCity = city;
      customerDepartment = department;
      customerAddress = address;
    }
  } else {
    fieldErrors.deliveryMethod = "Selecciona una forma de entrega.";
  }

  if (Object.keys(fieldErrors).length > 0 || !delivery || !customerPhone || !customerName || input.dataConsentAccepted !== true) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    value: {
      customerName,
      customerPhone,
      customerEmail,
      observations,
      dataConsentAccepted: true,
      delivery,
      customerAddress,
      customerCity,
      customerDepartment,
    },
  };
}
