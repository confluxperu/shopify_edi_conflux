export async function getCustomerMetafieldsData(customerId, accessToken, shop) {
  const response = await fetch(`https://${shop}/admin/api/2024-04/graphql.json`, {
    method: "POST",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query {
          customer(id: "gid://shopify/Customer/${customerId}") {
            metafields(first: 10, namespace: "custom") {
              edges {
                node {
                  key
                  value
                }
              }
            }
          }
        }
      `,
    }),
  });

  const json = await response.json();
  const metafields = json?.data?.customer?.metafields?.edges || [];  

  const tipo = metafields.find(f => f.node.key === "client_document_type");
  const numero = metafields.find(f => f.node.key === "client_document_number");

  return {
    tipoDocumento: tipo?.node?.value || '',
    numeroDocumento: numero?.node?.value || '',
  };
}
