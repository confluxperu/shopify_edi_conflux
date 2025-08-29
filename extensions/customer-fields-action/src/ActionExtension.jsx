import {useEffect, useState} from 'react';
import {
  reactExtension,
  useApi,
  AdminAction,
  BlockStack,
  Button,
  TextField,
  ChoiceList,
  Select,
  Banner,
  Text,
} from '@shopify/ui-extensions-react/admin';

import {
  setCustomerDocumentType,
  setCustomerDocumentNumber,
  getCustomerMetafields,
} from './utils';

const TARGET = 'admin.customer-details.action.render';

export default reactExtension(TARGET, () => <App />);

function App() {
  const { close, query, data, intents } = useApi(TARGET);
  const { i18n, ui } = useApi();

  const documentTypeURL = intents?.launchUrl
    ? new URL(intents.launchUrl).searchParams.get("client_document_type")
    : null;
  const documentNumberURL = intents?.launchUrl
    ? new URL(intents.launchUrl).searchParams.get("client_document_number")
    : null;

  const [loading, setLoadingInfo] = useState(true);
  const [documentType, setTipoDocumento] = useState(() => documentTypeURL ?? '1');
  const [documentNumber, setNumeroDocumento] = useState(documentNumberURL || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({ tipo: false, numero: false });

  useEffect(() => {
    const run = async () => {
      const customerId = data.selected?.[0]?.id;
      if (!customerId) return;
      const { documentType, documentNumber } = await getCustomerMetafields(query, customerId);
      if (documentType) {
        setTipoDocumento(documentType);
      }
      if (documentNumber) {
        setNumeroDocumento(documentNumber);
      }
      setLoadingInfo(false);
    };

    run();
  }, [data?.selected]);

  const handleSave = async () => {
    const validTipo = documentType.match(/^(0|1|4|6|7|A|B|C|D|E|F|G|H)$/i);
    const validNumero = documentNumber.length > 0 && documentNumber.length <= 15;

    setErrors({
      tipo: !validTipo,
      numero: !validNumero,
    });

    if (!validTipo || !validNumero) return;

    setIsSaving(true);
    try {
      const customerId = data.selected[0].id;

      await setCustomerDocumentType(customerId, documentType);
      await setCustomerDocumentNumber(customerId, documentNumber);

      close();
    } catch (error) {
      console.error('Error saving metafields:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return null;

  return (
    <AdminAction
      title="Datos del cliente"
      primaryAction={<Button onPress={handleSave} disabled={isSaving}>Guardar</Button>}
      secondaryAction={<Button onPress={close}>Cancelar</Button>}
    >
      <BlockStack>
        <Select
          label={i18n.translate("field.documentType")}
          options={[
            { label: i18n.translate("documentTypes.0"), value: '0' },
            { label: i18n.translate("documentTypes.1"), value: '1' },
            { label: i18n.translate("documentTypes.4"), value: '4' },
            { label: i18n.translate("documentTypes.6"), value: '6' },
            { label: i18n.translate("documentTypes.7"), value: '7' },
            { label: i18n.translate("documentTypes.A"), value: 'A' },
            { label: i18n.translate("documentTypes.B"), value: 'B' },
            { label: i18n.translate("documentTypes.C"), value: 'C' },
            { label: i18n.translate("documentTypes.D"), value: 'D' },
            { label: i18n.translate("documentTypes.E"), value: 'E' },
            { label: i18n.translate("documentTypes.F"), value: 'F' },
            { label: i18n.translate("documentTypes.G"), value: 'G' },
            { label: i18n.translate("documentTypes.H"), value: 'H' },
          ]}
          value={documentType}
          onChange={setTipoDocumento}
          error={
            errors.tipo
              ? i18n.translate("errors.invalidDocumentType")
              : undefined
          }
        />

        <TextField
          label={i18n.translate("field.documentNumber")}
          value={documentNumber}
          onChange={setNumeroDocumento}
          error={
            errors.numero
              ? i18n.translate("errors.invalidDocumentNumber")
              : undefined
          }
        />
      </BlockStack>
    </AdminAction>
  );
}
