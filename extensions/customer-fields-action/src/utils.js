export async function setCustomerDocumentNumber(customerId, documentNumber) {
  await createMetafieldDefinition({
    name: "Document Number",
    key: "client_document_number",
    description: "Customer document number",
    type: "single_line_text_field",
    validations: [{ name: "max", value: "15" }],
  });

  return await setCustomerMetafield(customerId, "client_document_number", documentNumber);
}

export async function setCustomerDocumentType(customerId, documentType) {
  await createMetafieldDefinition({
    name: "Document Type",
    key: "client_document_type",
    description: "Type of document according to catalog 06",
    type: "single_line_text_field",
    validations: [{
      name: "choices",
      value: "[\"0\",\"1\",\"4\",\"6\",\"7\",\"A\",\"B\",\"C\",\"D\",\"E\",\"F\",\"G\",\"H\"]"
    }],
  });

  return await setCustomerMetafield(customerId, "client_document_type", documentType);
}

async function createMetafieldDefinition({
  name,
  key,
  description,
  type,
  validations = []
}) {
  const variables = {
    namespace: "custom",
    key,
    name,
    type,
    ownerType: "CUSTOMER",
    description,
    validations
  };

  const query = `
    mutation CreateDefinition(
      $name: String!,
      $namespace: String!,
      $key: String!,
      $type: String!,
      $ownerType: MetafieldOwnerType!,
      $description: String!,
      $validations: [MetafieldDefinitionValidationInput!]
    ) {
      metafieldDefinitionCreate(definition: {
        name: $name,
        namespace: $namespace,
        key: $key,
        type: $type,
        ownerType: $ownerType,
        description: $description,
        validations: $validations,
      }) {
        createdDefinition { id }
        userErrors { field message }
      }
    }
  `;

  const res = await makeGraphQLQuery(query, variables);
  
  const result = res?.data?.metafieldDefinitionCreate;
  if (result?.userErrors?.length > 0) {
    console.error("Metafield definition errors:", result.userErrors);
  }

  if (!result?.createdDefinition?.id) {
    console.warn("❌ La definición no fue creada.");
  }
}

async function setCustomerMetafield(customerId, key, value) {
  
  const query = `
    mutation SetMetafield(
      $ownerId: ID!,
      $namespace: String!,
      $key: String!,
      $type: String!,
      $value: String!
    ) {
      metafieldsSet(metafields: [{
        ownerId: $ownerId,
        namespace: $namespace,
        key: $key,
        type: $type,
        value: $value
      }]) {
        userErrors {
          field
          message
          code
        }
      }
    }
  `;

  const variables = {
    ownerId: customerId,
    namespace: "custom",
    key,
    type: "single_line_text_field",
    value,
  };

  const res = await makeGraphQLQuery(query, variables);

  const result = res?.data?.metafieldsSet;
  
  if (result?.userErrors?.length > 0) {
    throw new Error(`Error setting metafield: ${JSON.stringify(result.userErrors)}`);
  }

  return res;
}

export async function getCustomerMetafields(query, customerId) {
  try {

    const response = await query(
      `query GetMetafields($id: ID!) {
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
      {
        variables: {
          id: customerId,
        },
      }
    );
    const metafields = response?.data?.customer?.metafields?.edges || [];
    const type = metafields.find(f => f.node.key === "client_document_type");
    const number = metafields.find(f => f.node.key === "client_document_number");

    return {
      documentType: type?.node?.value || '',
      documentNumber: number?.node?.value || '',
    };

  } catch (error) {
    console.error("❌ Error fetching metafields:", error);
    return {
      documentType: '',
      documentNumber: '',
    };
  }
}

async function makeGraphQLQuery(query, variables) {
  const res = await fetch("shopify:admin/api/graphql.json", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    console.error("Network error:", res.statusText);
  }

  return await res.json();
}
