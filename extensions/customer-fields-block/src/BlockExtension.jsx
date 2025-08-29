import { useEffect, useMemo, useState } from "react";
import {
  AdminBlock,
  BlockStack,
  Box,
  Button,
  Divider,
  Form,
  Icon,
  ProgressIndicator,
  Select,
  InlineStack,
  Text,
  reactExtension,
  useApi,
} from "@shopify/ui-extensions-react/admin";

import { getCustomerDocumentData, setCustomerDocumentData } from "./utils";

// The target used here must match the target used in the extension's toml file (./shopify.extension.toml)
const TARGET = 'admin.customer-details.block.render';
export default reactExtension(TARGET, () => <App />);

// Variables Globales
const opcionesDocumento = [
  { label: 'Doc. Trib. no Domiciliado', value: '0' },
  { label: 'DNI', value: '1' },
  { label: 'Carnet extranjería', value: '4' },
  { label: 'RUC', value: '6' },
  { label: 'Pasaporte', value: '7' },
  { label: 'Cédula diplomática', value: 'A' },
  { label: 'Doc. identidad país extranjero', value: 'B' },
  { label: 'SIN DOCUMENTO', value: 'C' },
  { label: 'Otros', value: 'D' },
  { label: 'RUC Instituciones Públicas', value: 'E' },
  { label: 'RUC Personas Naturales', value: 'F' },
  { label: 'Carnet de identidad extranjera', value: 'G' },
  { label: 'Registro único consular', value: 'H' },
];

function App() {
  // The useApi hook provides access to several useful APIs like i18n and data.
  const { navigation, data, i18n } = useApi(TARGET);
  const [loading, setLoading] = useState(true);
  const [initialValues, setInitialValues] = useState([]);
  const [documentData, setDocumentData] = useState({
    tipoDocumentoLabel: "",
    numero: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const customerId = data.selected[0].id;
  
  useEffect(() => {
    (async function getCustomerInfo() {
      // Obtención de metafields
      const customerId = data.selected[0].id;
      const res = await getCustomerDocumentData(customerId);
      const metafields = res?.data?.customer?.metafields?.edges || [];

      // Explora los campos
      const tipo = metafields
        .filter((m) => m.node.key === "client_document_type")
        .at(-1)?.node.value || "";
      const numero = metafields
        .filter((m) => m.node.key === "client_document_number")
        .at(-1)?.node.value || "";

      // Obtener la etiqueta del tipo de documento usando 'tipo'
      const tipoDocumentoLabel = opcionesDocumento.find(opt => opt.value === tipo)?.label || '';

      setDocumentData({ tipoDocumentoLabel, numero });
      setLoading(false);
    })();
  }, []);

  const handleSave = async () => {
    const customerId = data.selected[0].id;
    await setCustomerDocumentData(customerId, documentData.tipo, documentData.numero);
    // Puedes mostrar confirmación o cerrar modal, etc.
  };

  const onReset = () => {};

  return (
    <AdminBlock title="Customer Data">
      <Form id="customer-info-form" onSubmit={handleSave} onReset={onReset}>
        <BlockStack spacing="loose" padding="base" gap="400">
          <InlineStack blockAlignment="center" inlineSize="100%" gap="large" >
            <Text fontWeight="bold-300">{i18n.translate("field.documentType")}:</Text>
            <Text>{documentData.tipoDocumentoLabel}</Text>
          </InlineStack>
          <InlineStack blockAlignment="center" inlineSize="100%" gap="large" >
            <Text fontWeight="bold-300">{i18n.translate("field.documentNumber")}:</Text>
            <Text>{documentData.numero}</Text>
          </InlineStack>
          <InlineStack inlineAlignment="end">
            <Button
              variant="tertiary"
              onPress={() =>
                navigation?.navigate(
                  `extension:customer-fields-action?customerId=${customerId}`
                )
              }
              >
              <Icon name="EditMinor" />
            </Button>
          </InlineStack>
        </BlockStack>
      </Form>
    </AdminBlock>
  );
}