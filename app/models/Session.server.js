import db from "../db.server";

// Get all the sessions
export async function getSessions() {
  return await db.Session.findMany();
}

// Get token for a specific shop
export async function getSessionByShop(shop) {
  return await db.Session.findFirst({
    where: { shop },
  });
}