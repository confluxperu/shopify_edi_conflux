import db from "../db.server";

// Get all tokens
export async function getApiTokens() {
  return await db.apiToken.findMany();
}

// Get token from a specific store
export async function getApiTokenByShop(shop) {
  return await db.apiToken.findFirst({
    where: { shop },
  });
}

// Save new token
export async function saveApiToken(data) {
  return await db.apiToken.upsert({
    where: { shop: data.shop }, // clave única
    update: {
      apiName: data.apiName,
      clientId: data.clientId,
      secretKey: data.secretKey,
      webhookType: data.webhookType,
    },
    create: {
      shop: data.shop,
      apiName: data.apiName,
      clientId: data.clientId,
      secretKey: data.secretKey,
      webhookType: data.webhookType,
    },
  });
}

// Validate created tokens
export function validateApiToken(data) {
  const errors = {};

  if (!data.apiName) {
    errors.apiName = "API Name is required";
  }

  if (!data.clientId) {
    errors.clientId = "Client is required";
  }

  if (!data.secretKey) {
    errors.secretKey = "Secret Key is required";
  }

  if (!data.webhookType) {
    errors.webhookType = "Webhook Type is required";
  }

  if (Object.keys(errors).length) {
    return errors;
  }
}
