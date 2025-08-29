export async function setCustomerDocumentData(id, tipo, numero) {
  return await makeGraphQLQuery(
    `mutation SetCustomerMetafields(
      $ownerId: ID!
      $tipo: String!
      $numero: String!
    ) {
      metafieldsSet(metafields: [
        {
          namespace: "$app:cliente",
          key: "client_document_type",
          ownerId: $ownerId,
          type: "single_line_text_field",
          value: $tipo
        },
        {
          namespace: "$app:cliente",
          key: "client_document_number",
          ownerId: $ownerId,
          type: "single_line_text_field",
          value: $numero
        }
      ]) {
        userErrors {
          field
          message
        }
      }
    }`,
    {
      ownerId: id,
      tipo,
      numero,
    }
  );
}

export async function getCustomerDocumentData(customerId) {
  return await makeGraphQLQuery(
    `query Customer($id: ID!) {
      customer(id: $id) {
        metafields(first: 10, namespace: "custom") {
          edges {
            node {
              key
              value
            }
          }
        }
      }
    }`,
    { id: customerId }
  );
}

async function makeGraphQLQuery(query, variables) {
  const graphQLQuery = {
    query,
    variables,
  };

  const res = await fetch("shopify:admin/api/graphql.json", {
    method: "POST",
    body: JSON.stringify(graphQLQuery),
  });

  if (!res.ok) {
    console.error("Network error");
  }

  return await res.json();
}
