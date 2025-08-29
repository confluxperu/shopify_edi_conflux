import db from "../db.server";

// Guardar orden procesada
export async function saveProcessedOrder(orderId, shop) {
  return db.ProcessedOrder.create({
    data: {
      orderId,
      shop,
    },
  });
}

// Verificar si ya se procesó la orden
export async function isOrderProcessed(orderId) {
  const existing = await db.ProcessedOrder.findUnique({
    where: { orderId },
  });
  return !!existing;
}
