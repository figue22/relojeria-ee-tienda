"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCartVariants } from "@/app/actions/cart";
import type { CartVariantState } from "@/app/actions/cart";
import { submitOrder } from "@/app/actions/order";
import { useCart } from "@/components/cart/CartProvider";
import { calculateCartTotal } from "@/lib/cart";
import type { CartStoredItem } from "@/lib/cart";
import {
  DELIVERY_METHODS,
  LOCAL_DELIVERY_CITIES,
  getDeliveryQuote,
  type DeliveryMethod,
  type LocalDeliveryCity,
} from "@/lib/delivery.ts";
import { formatCOP } from "@/lib/format";

type CartLine = {
  colorId: string;
  quantity: number;
  productName: string;
  colorName: string;
  price: number;
  stock: number;
};

function buildCheckoutLines(
  items: CartStoredItem[],
  variants: Record<string, CartVariantState>
): { lines: CartLine[]; notices: string[]; nextItems: CartStoredItem[] } {
  const notices: string[] = [];
  const lines: CartLine[] = [];
  const nextItems: CartStoredItem[] = [];
  for (const item of items) {
    const v = variants[item.colorId];
    if (!v || !v.available || v.stock <= 0) {
      const name = v?.productName ? `"${v.productName}"` : "Un producto";
      notices.push(`${name} ya no está disponible y se quitó del carrito.`);
      continue;
    }
    const productName = v.productName ?? "Producto";
    const colorName = v.colorName ?? "";
    const price = v.price ?? 0;
    let quantity = item.quantity;
    if (quantity > v.stock) {
      quantity = v.stock;
      notices.push(
        `La cantidad de ${productName} (${colorName}) se ajustó a ${v.stock} por disponibilidad.`
      );
    }
    if (quantity < 1) continue;
    nextItems.push({ colorId: item.colorId, quantity });
    lines.push({ colorId: item.colorId, quantity, productName, colorName, price, stock: v.stock });
  }
  return { lines, notices, nextItems };
}

type FieldErrors = Record<string, string>;

type SubmitNotice = { notices: string[]; formError: string | null };

export function CheckoutForm() {
  const router = useRouter();
  const { items, hydrated, clearCart, replaceItems } = useCart();
  const [loading, setLoading] = useState(true);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [pageNotices, setPageNotices] = useState<string[]>([]);
  const submitNoticeRef = useRef<SubmitNotice | null>(null);
  const successRef = useRef(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [observations, setObservations] = useState("");
  const [dataConsent, setDataConsent] = useState(false);

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod | "">("");
  const [localDeliveryCity, setLocalDeliveryCity] = useState<LocalDeliveryCity | "">("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerDepartment, setCustomerDepartment] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (successRef.current) return;
    if (items.length === 0) {
      if (submitNoticeRef.current) {
        setLoading(false);
        return;
      }
      router.replace("/carrito");
      return;
    }
    let cancelled = false;
    (async () => {
      if (!submitNoticeRef.current) setLoading(true);
      try {
        const variants = await getCartVariants(items.map((i) => i.colorId));
        if (cancelled) return;
        const { lines: l, notices, nextItems } = buildCheckoutLines(items, variants);
        const changed =
          nextItems.length !== items.length ||
          nextItems.some((it, idx) => it.colorId !== items[idx]?.colorId || it.quantity !== items[idx]?.quantity);
        if (changed) replaceItems(nextItems);
        setLines(l);
        const submitNotice = submitNoticeRef.current;
        if (submitNotice) {
          setPageNotices(submitNotice.notices);
          if (submitNotice.formError) setFormError(submitNotice.formError);
          if (!changed) submitNoticeRef.current = null;
        } else {
          setPageNotices(notices);
        }
        if (nextItems.length === 0 && !submitNoticeRef.current) router.replace("/carrito");
      } catch {
        if (!cancelled) setFormError("No se pudo cargar el resumen del pedido. Intenta de nuevo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, items, replaceItems, router]);

  const subtotal = useMemo(
    () => calculateCartTotal(lines.map((l) => ({ unitPrice: l.price, quantity: l.quantity }))),
    [lines]
  );

  const deliverySelection = useMemo(() => {
    if (deliveryMethod === DELIVERY_METHODS.STORE_PICKUP) return { method: DELIVERY_METHODS.STORE_PICKUP };
    if (deliveryMethod === DELIVERY_METHODS.INTERRAPIDISIMO) return { method: DELIVERY_METHODS.INTERRAPIDISIMO };
    if (deliveryMethod === DELIVERY_METHODS.LOCAL_DELIVERY && localDeliveryCity) {
      return { method: DELIVERY_METHODS.LOCAL_DELIVERY, city: localDeliveryCity };
    }
    return null;
  }, [deliveryMethod, localDeliveryCity]);

  const quote = useMemo(() => {
    if (!deliverySelection) return null;
    const r = getDeliveryQuote(subtotal, deliverySelection);
    return r.ok ? r.quote : null;
  }, [subtotal, deliverySelection]);

  function onChangeDeliveryMethod(next: DeliveryMethod | "") {
    setDeliveryMethod(next);
    setFieldErrors((e) => ({ ...e, deliveryMethod: "", localDeliveryCity: "", customerAddress: "", customerCity: "", customerDepartment: "" }));
    if (next === DELIVERY_METHODS.STORE_PICKUP) {
      setLocalDeliveryCity("");
      setCustomerAddress("");
      setCustomerCity("");
      setCustomerDepartment("");
    } else if (next === DELIVERY_METHODS.LOCAL_DELIVERY) {
      setCustomerCity("");
      setCustomerDepartment("");
    } else if (next === DELIVERY_METHODS.INTERRAPIDISIMO) {
      setLocalDeliveryCity("");
    } else {
      setLocalDeliveryCity("");
      setCustomerAddress("");
      setCustomerCity("");
      setCustomerDepartment("");
    }
  }

  function onChangeLocalCity(next: LocalDeliveryCity | "") {
    setLocalDeliveryCity(next);
    setFieldErrors((e) => ({ ...e, localDeliveryCity: "" }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    submitNoticeRef.current = null;

    const input = {
      customerName,
      customerPhone,
      customerEmail,
      observations,
      dataConsentAccepted: dataConsent,
      deliveryMethod,
      localDeliveryCity,
      customerAddress,
      customerCity,
      customerDepartment,
    };

    try {
      const result = await submitOrder(input, items);
      if (result.ok) {
        try {
          sessionStorage.setItem(`relojeria-ee-last-whatsapp:${result.orderId}`, result.whatsappUrl);
        } catch {
          // ignore
        }
        successRef.current = true;
        clearCart();
        const confirmUrl = `/pedido/${result.orderId}/confirmacion`;
        router.replace(confirmUrl);
        window.location.assign(result.whatsappUrl);
        return;
      }

      if (result.kind === "field_errors") {
        setFieldErrors(result.fieldErrors);
        setFormError("Revisa los campos marcados.");
      } else if (result.kind === "cart_adjustments") {
        const adjusted = result.adjustedItems.map((i) => ({ colorId: i.colorId, quantity: i.quantity }));
        const notice = { notices: [result.message], formError: result.message };
        submitNoticeRef.current = notice;
        setPageNotices(notice.notices);
        setFormError(notice.formError);
        replaceItems(adjusted);
      } else if (result.kind === "cart_empty") {
        replaceItems([]);
        router.replace("/carrito");
        return;
      } else if (result.kind === "invalid_delivery") {
        setFieldErrors((prev) => ({ ...prev, deliveryMethod: result.message }));
        setFormError(result.message);
      } else {
        setFormError(result.message);
      }
    } catch {
      setFormError("No se pudo guardar el pedido. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated || loading) {
    return <p className="admin-muted">Cargando checkout...</p>;
  }

  if (items.length === 0) {
    const submitNotice = submitNoticeRef.current;
    if (submitNotice) {
      return (
        <div className="checkout-layout">
          <div className="checkout-form">
            {submitNotice.formError ? (
              <p className="form-error-global" role="alert">
                {submitNotice.formError}
              </p>
            ) : null}
            <div className="cart-notices" aria-live="polite">
              {submitNotice.notices.map((n, i) => (
                <p key={`${n}-${i}`} className="cart-notice-warning">
                  {n}
                </p>
              ))}
            </div>
            <p className="admin-muted">Tu carrito quedó vacío por los cambios de disponibilidad.</p>
            <button
              type="button"
              className="add-to-cart-button checkout-submit"
              onClick={() => router.replace("/carrito")}
            >
              Volver al carrito
            </button>
          </div>
        </div>
      );
    }
    return <p className="admin-muted">Redirigiendo al carrito...</p>;
  }

  const totalLabel = quote
    ? quote.shippingCostConfirmed
      ? formatCOP(quote.total)
      : `${formatCOP(quote.total)} + envío por confirmar`
    : "—";

  return (
    <div className="checkout-layout">
      <form className="checkout-form" onSubmit={onSubmit} noValidate>
        {formError ? (
          <p className="form-error-global" role="alert">
            {formError}
          </p>
        ) : null}
        {pageNotices.length > 0 ? (
          <div className="cart-notices" aria-live="polite">
            {pageNotices.map((n, i) => (
              <p key={`${n}-${i}`} className="cart-notice-warning">
                {n}
              </p>
            ))}
          </div>
        ) : null}

        <section className="checkout-section">
          <h2 className="checkout-section-title">Datos de contacto</h2>
          <div className="form-field">
            <label htmlFor="customerName">Nombre completo *</label>
            <input
              id="customerName"
              className={`form-input${fieldErrors.customerName ? " input-error" : ""}`}
              type="text"
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.customerName ? <p className="field-error">{fieldErrors.customerName}</p> : null}
          </div>
          <div className="form-field">
            <label htmlFor="customerPhone">Celular *</label>
            <input
              id="customerPhone"
              className={`form-input${fieldErrors.customerPhone ? " input-error" : ""}`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.customerPhone ? <p className="field-error">{fieldErrors.customerPhone}</p> : null}
          </div>
          <div className="form-field">
            <label htmlFor="customerEmail">Correo electrónico (opcional)</label>
            <input
              id="customerEmail"
              className={`form-input${fieldErrors.customerEmail ? " input-error" : ""}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.customerEmail ? <p className="field-error">{fieldErrors.customerEmail}</p> : null}
          </div>
          <div className="form-field">
            <label htmlFor="observations">Observaciones (opcional)</label>
            <textarea
              id="observations"
              className={`form-input form-textarea${fieldErrors.observations ? " input-error" : ""}`}
              maxLength={300}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              disabled={submitting}
            />
            <p className="admin-help">{observations.length}/300</p>
            {fieldErrors.observations ? <p className="field-error">{fieldErrors.observations}</p> : null}
          </div>
        </section>

        <section className="checkout-section">
          <h2 className="checkout-section-title">Entrega</h2>
          <div className="form-field">
            <span className="form-label">Forma de entrega *</span>
            <div className="delivery-options" role="radiogroup" aria-label="Forma de entrega">
              <label className="delivery-option">
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={DELIVERY_METHODS.STORE_PICKUP}
                  checked={deliveryMethod === DELIVERY_METHODS.STORE_PICKUP}
                  onChange={() => onChangeDeliveryMethod(DELIVERY_METHODS.STORE_PICKUP)}
                  disabled={submitting}
                />
                <span>Recoger en el local (sin costo de envío)</span>
              </label>
              <label className="delivery-option">
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={DELIVERY_METHODS.LOCAL_DELIVERY}
                  checked={deliveryMethod === DELIVERY_METHODS.LOCAL_DELIVERY}
                  onChange={() => onChangeDeliveryMethod(DELIVERY_METHODS.LOCAL_DELIVERY)}
                  disabled={submitting}
                />
                <span>Domicilio (Chinchiná, Manizales o Villamaría)</span>
              </label>
              <label className="delivery-option">
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={DELIVERY_METHODS.INTERRAPIDISIMO}
                  checked={deliveryMethod === DELIVERY_METHODS.INTERRAPIDISIMO}
                  onChange={() => onChangeDeliveryMethod(DELIVERY_METHODS.INTERRAPIDISIMO)}
                  disabled={submitting}
                />
                <span>Envío a otra ciudad con Interrapidísimo (costo por confirmar)</span>
              </label>
            </div>
            {fieldErrors.deliveryMethod ? <p className="field-error">{fieldErrors.deliveryMethod}</p> : null}
          </div>

          {deliveryMethod === DELIVERY_METHODS.LOCAL_DELIVERY ? (
            <>
              <div className="form-field">
                <label htmlFor="localDeliveryCity">Ciudad *</label>
                <select
                  id="localDeliveryCity"
                  className={`form-input${fieldErrors.localDeliveryCity ? " input-error" : ""}`}
                  value={localDeliveryCity}
                  onChange={(e) => onChangeLocalCity(e.target.value as LocalDeliveryCity | "")}
                  disabled={submitting}
                >
                  <option value="">Selecciona una ciudad</option>
                  <option value={LOCAL_DELIVERY_CITIES.CHINCHINA}>Chinchiná</option>
                  <option value={LOCAL_DELIVERY_CITIES.MANIZALES}>Manizales</option>
                  <option value={LOCAL_DELIVERY_CITIES.VILLAMARIA}>Villamaría</option>
                </select>
                {fieldErrors.localDeliveryCity ? <p className="field-error">{fieldErrors.localDeliveryCity}</p> : null}
              </div>
              <div className="form-field">
                <label htmlFor="customerAddressLocal">Dirección de entrega *</label>
                <input
                  id="customerAddressLocal"
                  className={`form-input${fieldErrors.customerAddress ? " input-error" : ""}`}
                  type="text"
                  autoComplete="street-address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  disabled={submitting}
                />
                {fieldErrors.customerAddress ? <p className="field-error">{fieldErrors.customerAddress}</p> : null}
              </div>
            </>
          ) : null}

          {deliveryMethod === DELIVERY_METHODS.INTERRAPIDISIMO ? (
            <>
              <div className="form-field">
                <label htmlFor="customerCity">Ciudad *</label>
                <input
                  id="customerCity"
                  className={`form-input${fieldErrors.customerCity ? " input-error" : ""}`}
                  type="text"
                  autoComplete="address-level2"
                  value={customerCity}
                  onChange={(e) => setCustomerCity(e.target.value)}
                  disabled={submitting}
                />
                {fieldErrors.customerCity ? <p className="field-error">{fieldErrors.customerCity}</p> : null}
              </div>
              <div className="form-field">
                <label htmlFor="customerDepartment">Departamento *</label>
                <input
                  id="customerDepartment"
                  className={`form-input${fieldErrors.customerDepartment ? " input-error" : ""}`}
                  type="text"
                  autoComplete="address-level1"
                  value={customerDepartment}
                  onChange={(e) => setCustomerDepartment(e.target.value)}
                  disabled={submitting}
                />
                {fieldErrors.customerDepartment ? <p className="field-error">{fieldErrors.customerDepartment}</p> : null}
              </div>
              <div className="form-field">
                <label htmlFor="customerAddressInter">Dirección de entrega *</label>
                <input
                  id="customerAddressInter"
                  className={`form-input${fieldErrors.customerAddress ? " input-error" : ""}`}
                  type="text"
                  autoComplete="street-address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  disabled={submitting}
                />
                {fieldErrors.customerAddress ? <p className="field-error">{fieldErrors.customerAddress}</p> : null}
              </div>
              <p className="admin-muted">El costo de envío se confirmará por WhatsApp con el negocio.</p>
            </>
          ) : null}
        </section>

        <section className="checkout-section">
          <div className="form-field">
            <label className="consent-label">
              <input
                type="checkbox"
                checked={dataConsent}
                onChange={(e) => setDataConsent(e.target.checked)}
                disabled={submitting}
              />
              <span>
                Acepto la{" "}
                <a href="/legales" target="_blank" rel="noopener noreferrer" className="admin-inline-link">
                  Política de tratamiento de datos personales
                </a>
                . *
              </span>
            </label>
            {fieldErrors.dataConsentAccepted ? (
              <p className="field-error">{fieldErrors.dataConsentAccepted}</p>
            ) : null}
          </div>
        </section>

        <button type="submit" className="add-to-cart-button checkout-submit" disabled={submitting}>
          {submitting ? "Guardando..." : "Confirmar pedido"}
        </button>
      </form>

      <aside className="checkout-summary" aria-label="Resumen del pedido">
        <h2 className="checkout-section-title">Resumen</h2>
        <ul className="checkout-summary-lines">
          {lines.map((line) => (
            <li key={line.colorId} className="checkout-summary-line">
              <span>
                {line.productName} ({line.colorName}) x{line.quantity}
              </span>
              <span>{formatCOP(line.price * line.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="checkout-summary-totals">
          <p className="cart-summary-row">
            <span>Subtotal</span>
            <span>{formatCOP(subtotal)}</span>
          </p>
          <p className="cart-summary-row">
            <span>Envío</span>
            <span>
              {quote
                ? quote.shippingCostConfirmed
                  ? formatCOP(quote.shippingCost)
                  : "Por confirmar"
                : "—"}
            </span>
          </p>
          <p className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>{totalLabel}</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
