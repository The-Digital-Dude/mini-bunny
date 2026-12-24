// Integration credentials that can be set from Admin → Settings.
// Pure metadata (safe to import in client components). Values live in the `settings` table;
// the matching environment variable is used only when nothing is saved there.

export type IntegrationGroup = "sms" | "steadfast" | "carrybee" | "pathao" | "whatsapp" | "sslcommerz" | "uddoktapay" | "meta" | "fraud"

export type IntegrationField = {
  key: string
  env: string
  group: IntegrationGroup
  label: string
  secret: boolean
  placeholder?: string
  hint?: string
}

export const INTEGRATION_GROUPS: { id: IntegrationGroup; title: string; description: string }[] = [
  { id: "meta", title: "Meta Conversions API", description: "Sends purchases to Meta from the server as well as the browser. The Pixel / dataset ID is set under Marketing & SEO." },
  { id: "sms", title: "SMS (BulkSMSBD)", description: "Order status texts to customers (confirmed, shipped, delivered, cancelled)." },
  { id: "steadfast", title: "Steadfast Courier", description: "One-click parcel booking and delivery status sync." },
  { id: "carrybee", title: "Carrybee Courier", description: "Parcel booking and delivery status sync." },
  { id: "fraud", title: "Courier Fraud Check", description: "A customer's delivery record across Steadfast, Pathao, RedX, Carrybee and Paperfly. Their phone number is sent to this service only when you press Check." },
  { id: "pathao", title: "Pathao Courier", description: "Pathao merchant API credentials." },
  { id: "sslcommerz", title: "SSLCommerz", description: "Card and mobile banking payments. Appears at checkout once store ID and password are saved." },
  { id: "uddoktapay", title: "UddoktaPay", description: "bKash/Nagad/Rocket gateway. Appears at checkout once URL and API key are saved." },
  { id: "whatsapp", title: "WhatsApp Cloud API", description: "Send order updates automatically. Without it, admins get a ready-to-send chat link." },
]

export const INTEGRATION_FIELDS: IntegrationField[] = [
  { key: "meta_capi_access_token", env: "META_CAPI_ACCESS_TOKEN", group: "meta", label: "Access token", secret: true, hint: "Events Manager → your dataset → Settings → Conversions API." },
  { key: "meta_test_event_code", env: "META_TEST_EVENT_CODE", group: "meta", label: "Test event code (leave blank when live)", secret: false, placeholder: "TEST12345", hint: "While set, events only appear under Test Events and are not counted." },

  { key: "sms_api_key", env: "SMS_API_KEY", group: "sms", label: "API key", secret: true },
  { key: "sms_sender_id", env: "SMS_SENDER_ID", group: "sms", label: "Sender ID", secret: false, placeholder: "e.g. MiniBunny" },
  { key: "sms_api_url", env: "SMS_API_URL", group: "sms", label: "API URL (optional)", secret: false, placeholder: "http://bulksmsbd.net/api/smsapi" },

  { key: "steadfast_api_key", env: "STEADFAST_API_KEY", group: "steadfast", label: "API key", secret: true },
  { key: "steadfast_secret_key", env: "STEADFAST_SECRET_KEY", group: "steadfast", label: "Secret key", secret: true },
  { key: "steadfast_webhook_token", env: "STEADFAST_WEBHOOK_TOKEN", group: "steadfast", label: "Webhook auth token", secret: true, hint: "Make up a long random value and paste the same one into Steadfast → Webhook → Auth Token. Without it, courier updates are refused." },

  { key: "carrybee_client_id", env: "CARRYBEE_CLIENT_ID", group: "carrybee", label: "Client ID", secret: false, hint: "Carrybee → API Credentials." },
  { key: "carrybee_client_secret", env: "CARRYBEE_CLIENT_SECRET", group: "carrybee", label: "Client secret", secret: true },
  { key: "carrybee_client_context", env: "CARRYBEE_CLIENT_CONTEXT", group: "carrybee", label: "Client context", secret: true },
  { key: "carrybee_store_id", env: "CARRYBEE_STORE_ID", group: "carrybee", label: "Pickup store ID", secret: false, hint: "Save the keys, then press Load stores." },
  { key: "carrybee_base_url", env: "CARRYBEE_BASE_URL", group: "carrybee", label: "API base URL (optional)", secret: false, placeholder: "https://developers.carrybee.com", hint: "For testing use https://sandbox.carrybee.com with sandbox keys." },
  { key: "carrybee_webhook_secret", env: "CARRYBEE_WEBHOOK_SECRET", group: "carrybee", label: "Webhook secret", secret: true, hint: "The secret from Carrybee → Webhook Integration. Without it, courier updates are refused." },

  { key: "fraud_api_key", env: "FRAUD_API_KEY", group: "fraud", label: "API key", secret: true, hint: "From your account at fraudchecker.smartposbd.com." },
  { key: "fraud_api_domain", env: "FRAUD_API_DOMAIN", group: "fraud", label: "Locked website (only if the key has Domain Lock)", secret: false, placeholder: "minibunnybd.com" },
  { key: "fraud_api_base_url", env: "FRAUD_API_BASE_URL", group: "fraud", label: "API base URL (optional)", secret: false, placeholder: "https://fraudchecker.smartposbd.com" },

  { key: "pathao_client_id", env: "PATHAO_CLIENT_ID", group: "pathao", label: "Client ID", secret: false },
  { key: "pathao_client_secret", env: "PATHAO_CLIENT_SECRET", group: "pathao", label: "Client secret", secret: true },
  { key: "pathao_username", env: "PATHAO_USERNAME", group: "pathao", label: "Username (email)", secret: false },
  { key: "pathao_password", env: "PATHAO_PASSWORD", group: "pathao", label: "Password", secret: true },
  { key: "pathao_store_id", env: "PATHAO_STORE_ID", group: "pathao", label: "Store ID", secret: false },
  { key: "pathao_base_url", env: "PATHAO_BASE_URL", group: "pathao", label: "API base URL (optional)", secret: false, placeholder: "https://api-hermes.pathao.com" },

  { key: "ssl_store_id", env: "SSL_STORE_ID", group: "sslcommerz", label: "Store ID", secret: false },
  { key: "ssl_store_password", env: "SSL_STORE_PASSWORD", group: "sslcommerz", label: "Store password", secret: true },
  { key: "ssl_mode", env: "SSL_MODE", group: "sslcommerz", label: "Mode", secret: false, placeholder: "sandbox or live" },

  { key: "uddoktapay_base_url", env: "UDDOKTAPAY_BASE_URL", group: "uddoktapay", label: "Base URL", secret: false },
  { key: "uddoktapay_api_key", env: "UDDOKTAPAY_API_KEY", group: "uddoktapay", label: "API key", secret: true },

  { key: "whatsapp_api_token", env: "WHATSAPP_API_TOKEN", group: "whatsapp", label: "Access token", secret: true },
  { key: "whatsapp_phone_number_id", env: "WHATSAPP_PHONE_NUMBER_ID", group: "whatsapp", label: "Phone number ID", secret: false },
]

export const INTEGRATION_KEYS = INTEGRATION_FIELDS.map((f) => f.key)
export const SECRET_MASK = "••••••••"
