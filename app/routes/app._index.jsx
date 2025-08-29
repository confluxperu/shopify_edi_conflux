import { useState } from "react";
import { json, redirect } from "@remix-run/node";
import { useLoaderData, useActionData, useNavigation, useSubmit } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  Text,
  TextField,
  Select,
  PageActions,
} from "@shopify/polaris";

import esStrings from "../locales/es.json";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getApiTokenByShop, validateApiToken, saveApiToken } from "../models/ApiToken.server";
import { getBillingConfigByShop, validateBillingConfig, saveBillingConfig } from "../models/BillingConfig.server"


export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const { shop } = session;
  // Get data configuration
  const token = await getApiTokenByShop(shop);
  const billing_config = await getBillingConfigByShop(shop);
  return {
    token: token || { shop, apiName: "API Conflux", clientId: "", secretKey: "", webhookType: "" },
    billing_config: billing_config || { shop, receiptSeries: "", invoiceSeries: "" },
  };
};


export async function action({ request }) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;
  const form = Object.fromEntries(await request.formData());
  // Save token
  const data = {
    shop,
    apiName: form.apiName || "",
    clientId: form.clientId || "",
    secretKey: form.secretKey || "",
    webhookType: form.webhookType || "",
  };
  const errors = validateApiToken(data);
  if (errors) {
    return json({ errors }, { status: 422 });
  }
  await saveApiToken(data);

  // Save bill configuration
  const billingData = {
    shop,
    receiptSeries: form.receiptSeries || "",
    invoiceSeries: form.invoiceSeries || "",
  };
  const billingErrors = validateBillingConfig(billingData);
  if (billingErrors) {
    return json({ errors: billingErrors }, { status: 422 });
  }
  await saveBillingConfig(billingData);

  return redirect("/app");
}

export default function Index() {
  const { token, billing_config } = useLoaderData();
  const errors = useActionData()?.errors || {};
  const [formState, setFormState] = useState({ ...token, ...billing_config });
  const [cleanFormState, setCleanFormState] = useState({ ...token, ...billing_config });
  const isDirty = JSON.stringify(formState) !== JSON.stringify(cleanFormState);
  const shopify = useAppBridge();
  const nav = useNavigation();
  const isSaving = nav.state === "submitting";
  const submit = useSubmit();

  function handleSave() {
    const data = {
      apiName: formState.apiName,
      clientId: formState.clientId,
      secretKey: formState.secretKey,
      webhookType: formState.webhookType,
      receiptSeries: formState.receiptSeries,
      invoiceSeries: formState.invoiceSeries,
    };
    setCleanFormState({ ...formState });
    submit(data, { method: "post" });
    // shopify.toast.show(esStrings.home.CorrectSave);
  }

  return (
    <Page>
      <TitleBar title={esStrings.home.titleBar}>
        <button
          onClick={handleSave}
          disabled={!isDirty || isSaving}
          style={{
            cursor: (!isDirty || isSaving) ? "not-allowed" : "pointer",
            opacity: (!isDirty || isSaving) ? 0.5 : 1,
          }}
        >
          {isSaving ? esStrings.home.saving : esStrings.home.save}
        </button>
      </TitleBar>
      <Layout>
        {/* Subtítulo para separar secciones */}
        <Layout.Section>
          <Text as="strong" variant="heading2xl">
            {esStrings.home.welcome}
          </Text>
        </Layout.Section>
        <Layout.Section>
          <BlockStack gap="500">
            <Card>
              <BlockStack gap="500">
                <Text>
                  {esStrings.home.description}
                </Text>
                <TextField
                  id="shop"
                  label={esStrings.field.shop}
                  value={formState.shop}
                  disabled
                />
                <TextField
                  id="apiName"
                  label={esStrings.field.apiName}
                  autoComplete="off"
                  value={formState.apiName}
                  disabled
                />
                <TextField
                  id="clientId"
                  label={esStrings.field.clientId}
                  autoComplete="off"
                  value={formState.clientId}
                  onChange={(clientId) => setFormState({ ...formState, clientId })}
                  error={errors.clientId}
                />
                <TextField
                  id="secretKey"
                  label={esStrings.field.secretKey}
                  autoComplete="off"
                  value={formState.secretKey}
                  onChange={(secretKey) => setFormState({ ...formState, secretKey })}
                  error={errors.secretKey}
                  type="password"
                />
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>

        {/* Subtítulo para separar secciones */}
        <Layout.Section>
          <Text as="h3" variant="headingLg">
            {esStrings.home.configuration}
          </Text>
        </Layout.Section>

        {/* Card: Webhook & Billing Configuration */}
        <Layout.Section>
          <Card title="Webhook & Billing Configuration" sectioned>
            <BlockStack gap="400">
              <Select
                label={esStrings.field.webhookType}
                options={[
                  { label: esStrings.options.ordersCreate, value: 'orders/create' },
                  { label: esStrings.options.ordersPaid, value: 'orders/paid' },
                ]}
                onChange={(value) => setFormState({ ...formState, webhookType: value })}
                value={formState.webhookType}
              />
              <TextField
                id="receiptSerie"
                label={esStrings.field.receiptSerie}
                value={formState.receiptSeries}
                onChange={(receiptSeries) => setFormState({ ...formState, receiptSeries })}
                error={errors.receiptSeries}
              />
              <TextField
                id="invoiceSerie"
                label={esStrings.field.invoiceSerie}
                value={formState.invoiceSeries}
                onChange={(invoiceSeries) => setFormState({ ...formState, invoiceSeries })}
                error={errors.invoiceSeries}
              />
            </BlockStack>
          </Card>
        </Layout.Section>
        {/* Actions */} 
        <Layout.Section>
          <PageActions 
            primaryAction={{ 
              content: esStrings.home.save, 
              loading: isSaving, 
              disabled: !isDirty || isSaving, 
              onAction: handleSave, }} 
              />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
