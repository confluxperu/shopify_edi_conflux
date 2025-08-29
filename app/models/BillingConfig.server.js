import db from "../db.server";

// Get bill configuration from a specific store
export async function getBillingConfigByShop(shop) {
  return await db.BillingConfig.findFirst({
    where: { shop },
  });
}

// Save new bill configuration
export async function saveBillingConfig(data) {
  return await db.BillingConfig.upsert({
    where: { shop: data.shop }, // clave única
    update: {
      receiptSeries: data.receiptSeries,
      invoiceSeries: data.invoiceSeries,
    },
    create: {
      shop: data.shop,
      receiptSeries: data.receiptSeries,
      invoiceSeries: data.invoiceSeries,
    },
  });
}

// Validate created bill configurations
export function validateBillingConfig(data) {
  const errors = {};

  if (!data.receiptSeries) {
    errors.receiptSeries = "Receipt Serie is required";
  }

  if (!data.invoiceSeries) {
    errors.invoiceSeries = "Invoice Serie is required";
  }

  if (Object.keys(errors).length) {
    return errors;
  }
}
