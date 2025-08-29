// app/routes/webhooks/app/orders-paid.jsx

import axios from "axios";
import { json } from "@remix-run/node";
import { getApiTokenByShop } from "../models/ApiToken.server"; // importa tu función
import { getSessionByShop } from "../models/Session.server";
import { getBillingConfigByShop } from "../models/BillingConfig.server";
import { getCustomerMetafieldsData } from "../utils/shopifyCustomerMetafields";
import { isWebhookProcessed, saveProcessedWebhook } from "../models/ProcessedWebhook.server";
import { isOrderProcessed, saveProcessedOrder } from "../models/ProcessedOrder.server";


// Webhook de Shopify Remix
export const action = async ({ request }) => {
  try {

    const webhookId = request.headers.get("x-shopify-webhook-id");
    const shop = request.headers.get("x-shopify-shop-domain");
    const topic = request.headers.get("x-shopify-topic");        
    const payload = await request.text();

    let data;
    try {
      data = JSON.parse(payload);
    } catch (err) {
      console.error("❌ Payload inválido:", payload);
      return json({ success: false, error: "Invalid JSON" }, { status: 400 });
    }

    const orderId = BigInt(data.id);
    const customerId = data?.customer?.id;

    // Obtener configuraciones de la tienda
    const token = await getApiTokenByShop(shop);
    const session = await getSessionByShop(shop);
    const billConfig = await getBillingConfigByShop(shop);

    // Si no corresponde procesar este webhook, salir antes
    if (!token || token.webhookType !== "orders/paid") {
      return json({ success: false, message: "Webhook ignored by user preference" });
    }

    // Registrar webhook (aunque ya exista, no cortar flujo)
    const alreadyWebhook = await isWebhookProcessed(webhookId);
    if (!alreadyWebhook) {
      await saveProcessedWebhook({ id: webhookId, shop, topic });
    }

    // Validar idempotencia de la orden
    if (await isOrderProcessed(orderId)) {
      return json({ status: "duplicate-order" }, { status: 200 });
    }

    // Procesar y enviar a Conflux
    const result = await sendToConflux({
      orderData: data,
      secretKey: token.secretKey,
      customerId,
      billConfig,
      accessToken: session.accessToken,
      shop,
    });

    if (!result.success) {
      // ❌ fallo al enviar → Shopify reintentará
      return json({ success: false, error: result.error }, { status: 500 });
    }

    // ✅ marcar la orden como procesada solo si se envió bien
    await saveProcessedOrder(orderId, shop);

    return json(result);

  } catch (err) {
    console.error("❌ General error:", err.message);
    return json({ success: false, error: err.message }, { status: 500 });
  }
};

// Función para formatear y enviar la orden a Conflux
const sendToConflux = async ({ orderData, secretKey, customerId, billConfig, accessToken, shop }) => {
  const customerMetafields = await getCustomerMetafieldsData(customerId, accessToken, shop);
  try {
    const round2 = (val) => Number(Number(val).toFixed(2));
    // Prioridad: datos directos de orderData
    const customer = orderData.customer || {};
    const cliente_tipo_de_documento = customerMetafields.tipoDocumento || "1";
    const cliente_numero_de_documento = customerMetafields.numeroDocumento || "00000000";
    const cliente_denominacion = `${customer.first_name || customer.last_name || ""}`.trim() || "CLIENTES VARIOS";
    const direccion = customer.default_address || {};
    const cliente_direccion = [
      direccion.address1 || '',
      direccion.address2 || '',
      direccion.city ? ', ' + direccion.city : '',
      direccion.province ? ', ' + direccion.province : '',
      direccion.country ? ', ' + direccion.country : ''
    ].join('').trim();
    const cliente_email = customer.email || "demo@gmail.com";
    const cliente_email_1 = "";
    const cliente_email_2 = "";
    
    // Mapear datos reales del pedido Shopify a los campos de Conflux
    // Billing settings
    const tipo_de_comprobante = cliente_tipo_de_documento === "6" ? "01" : "03";
    const serie = tipo_de_comprobante === "01"
      ? billConfig?.invoiceSeries || "F001"
      : billConfig?.receiptSeries || "B001";
    // const numero = orderData.order_number?.toString().padStart(8, "0") || "00000001";
    const tipo_de_operacion = "0101";
    const moneda = orderData.currency || "PEN";
    const fecha_de_emision = orderData.created_at?.split("T")[0] || new Date().toISOString().split("T")[0];

    // Items
    const items = (orderData.line_items || []).map((item, idx) => {
      const unit_price = Number(item.price); // precio por unidad sin IGV
      const quantity = Number(item.quantity);
      const igv_rate = item.tax_lines?.find(t => t.title === "IGV")?.rate || 0;

      const total_discount = Number(item.total_discount || 0); // descuento total de la línea
      const subtotal = round2(unit_price * quantity - total_discount); // base imponible total
      const igv = round2(subtotal * igv_rate);
      const total_con_igv = round2(subtotal + igv);

      return {
        unidad_de_medida: "NIU",
        codigo: item.sku || String(idx + 1),
        descripcion: item.title,
        cantidad: String(quantity),
        valor_unitario: unit_price.toFixed(2), // sin IGV
        precio_unitario: round2(unit_price * (1 + igv_rate)).toFixed(2), // con IGV, sin descuento
        descuento_importe: total_discount.toFixed(2),
        subtotal: subtotal.toFixed(2), // sin IGV
        tipo_de_igv: "10", // gravado
        igv: igv.toFixed(2),
        total: total_con_igv.toFixed(2),
        codigo_producto_sunat: ""
      };
    });
    
    // Agregar el envío como item adicional si existe
    if (orderData.shipping_lines && orderData.shipping_lines.length > 0) {
      orderData.shipping_lines.forEach((shipping) => {
        const total_shipping = Number(shipping.price || shipping.discounted_price || 0);
        const has_shipping_igv = shipping.tax_lines && shipping.tax_lines.length > 0;
        const tipo_de_igv = has_shipping_igv ? "10" : "20";
        const igv_rate = has_shipping_igv ? (shipping.tax_lines.find(t => t.title === "IGV")?.rate || 0.18) : 0;
        const subtotal = has_shipping_igv ? round2(total_shipping / (1 + igv_rate)) : total_shipping;
        const igv = has_shipping_igv ? round2(total_shipping - subtotal) : 0;

        items.push({
          unidad_de_medida: "NIU",
          codigo: "ENVIO",
          descripcion: shipping.title || "Envío",
          cantidad: "1",
          valor_unitario: subtotal.toFixed(2),
          precio_unitario: total_shipping.toFixed(2),
          descuento_importe: "0",
          subtotal: subtotal.toFixed(2),
          tipo_de_igv,
          igv: igv.toFixed(2),
          total: total_shipping.toFixed(2),
          codigo_producto_sunat: ""
        });
      });
    }
    
    // Totales
    const porcentaje_de_igv = (orderData.tax_lines?.[0]?.rate ?? 0) * 100;
    const descuento_global = orderData.discount_codes?.reduce((acc, d) => acc + Number(d.amount || 0), 0);

    const tiposGravados = ["10", "11", "12", "13", "14", "15", "16", "17"];
    const tiposExonerados = ["20", "21"];
    const tiposInafectos = ["30", "31", "32", "33", "34", "35", "36", "37", "40"];
    let total_gravada = round2(
      items
        .filter(item => tiposGravados.includes(String(item.tipo_de_igv)))
        .reduce((sum, item) => sum + Number(item.subtotal), 0)
    );
    let total_exonerada = round2(
      items
        .filter(item => tiposExonerados.includes(String(item.tipo_de_igv)))
        .reduce((sum, item) => sum + Number(item.subtotal), 0)
    );
    let total_inafecta = round2(
      items
        .filter(item => tiposInafectos.includes(String(item.tipo_de_igv)))
        .reduce((sum, item) => sum + Number(item.subtotal), 0)
    );
    let total_igv = round2(items.reduce((sum, item) => sum + Number(item.igv), 0));
    let total = round2(items.reduce((sum, item) => sum + Number(item.total), 0));

    if (descuento_global > 0) {
      total_gravada = round2(total_gravada - descuento_global);
      total_igv = round2(total_gravada * (porcentaje_de_igv / 100));
      total = round2(total_gravada + total_exonerada + total_inafecta + total_igv);
    }

    const total_gratuita = "0";
    const total_otros_cargos = "0";
    const total_prepagado = "0";
    const detraccion = false;
    const observaciones = orderData.note || "";
    const condiciones_de_pago = orderData.financial_status || "";
    const medio_de_pago = Array.isArray(orderData.payment_gateway_names) && orderData.payment_gateway_names.length > 0 ? orderData.payment_gateway_names[0] : "";
    
    
    // Payload final
    const payload = {
      enviar: true,
      tipo_de_comprobante,
      serie,
      tipo_de_operacion,
      cliente_tipo_de_documento,
      cliente_numero_de_documento,
      cliente_denominacion,
      cliente_direccion,
      cliente_email,
      cliente_email_1,
      cliente_email_2,
      fecha_de_emision: fecha_de_emision,
      moneda,
      porcentaje_de_igv,
      descuento_importe: descuento_global.toFixed(2),
      total_prepagado,
      total_gravada: total_gravada.toFixed(2),
      total_inafecta: total_inafecta.toFixed(2),
      total_exonerada: total_exonerada.toFixed(2),
      total_igv: total_igv.toFixed(2),
      total_gratuita,
      total_otros_cargos,
      total: total.toFixed(2),
      detraccion,
      observaciones,
      condiciones_de_pago,
      medio_de_pago,
      placa_vehiculo: "",
      orden_compra_servicio: "",
      items
    };
    
    const response = await axios.post("https://einvoice.conflux.pe/api/v/1/account_einvoice/invoice/", payload, {
      headers: {
        "Authorization": `Token ${secretKey}`,
        "Content-Type": "application/json"
      }
    });
    
    console.log("✅ Sent to Conflux:", response.data);
    return { success: true, response: response.data };
  } catch (error) {
    console.error("❌ Error sending to Conflux:", error.response?.data || error.message);
    return { success: false, error: error.message };
  }
};

// CAMPOS FALTANTES ***************
// ❎tipo_de_comprobante
// tipo_de_operacion
// ❎serie
// ❎cliente_tipo_de_documento
// ❎cliente_numero_de_documento
// total_exonerada
// total_gratuita
// total_otros_cargos
// total_prepagado
// ❎descuento_importe
// detraccion (Se pueden crear metafields en los pedidos)
// placa_vehiculo (No va por ahora)
// orden_compra_servicio (No va por ahora)
// En items: tipo_de_igv (Es un campo adicional dentro de el igv)