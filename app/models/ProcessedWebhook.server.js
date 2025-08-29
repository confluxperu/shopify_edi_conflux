import db from "../db.server";

// Guardar un webhook procesado
export async function saveProcessedWebhook({ id, shop, topic }) {
  return db.ProcessedWebhook.create({
    data: {
      id,  // x-shopify-webhook-id
      shop,
      topic,
    },
  });
}

// Verificar si ya se procesó
export async function isWebhookProcessed(id) {
  const existing = await db.ProcessedWebhook.findUnique({
    where: { id },
  });
  return !!existing;
}
