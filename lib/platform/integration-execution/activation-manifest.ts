/**
 * Consolidated provider integration activation manifest (no secret values).
 * Human-readable companion: docs/INTEGRATION-ACTIVATION-MANIFEST.md
 */

export type IntegrationActivationRow = {
  integration: string
  provider: string
  sourceStatus: 'IMPLEMENTED' | 'PARTIAL' | 'BLOCKED' | 'DEFERRED'
  envVars: string[]
  externalPermissions: string[]
  oauthApprovals: string[]
  migrationDependencies: string[]
  featureFlags: string[]
  ownerDecisions: string[]
  activationProcedure: string
  rollbackProcedure: string
}

export const PENDING_MIGRATIONS_INVENTORY = [
  '20261123120000_batch10a_crm_company_suppression_lift',
  '20261206180000_integration_execution_campaigns',
  '20261206200000_int_gap_ai_workforce_durable',
] as const

export const INTEGRATION_ACTIVATION_MANIFEST: IntegrationActivationRow[] = [
  {
    integration: 'Postiz social channels',
    provider: 'Postiz',
    sourceStatus: 'IMPLEMENTED',
    envVars: ['POSTIZ_API_ENABLED', 'POSTIZ_API_SECRET_REF', 'POSTIZ_BASE_URL', 'SOCIAL_OAUTH_CONNECT_ENABLED'],
    externalPermissions: ['Postiz workspace API key', 'Per-platform OAuth apps'],
    oauthApprovals: ['Meta/TikTok/YouTube/LinkedIn app review where applicable'],
    migrationDependencies: ['20261206180000_integration_execution_campaigns (campaign tables, not applied)'],
    featureFlags: ['POSTIZ_LIVE_PUBLISHING_ENABLED default off'],
    ownerDecisions: ['Postiz workspace tenancy mapping'],
    activationProcedure: 'Configure API secret → discover channels → map tenant integrations → enable publish flag only after approval workflow verified.',
    rollbackProcedure: 'Disable POSTIZ_LIVE_PUBLISHING_ENABLED and POSTIZ_API_ENABLED.',
  },
  {
    integration: 'Chatwoot conversations',
    provider: 'Chatwoot',
    sourceStatus: 'IMPLEMENTED',
    envVars: ['CHATWOOT_API_ENABLED', 'CHATWOOT_BASE_URL', 'CHATWOOT_API_ACCESS_TOKEN'],
    externalPermissions: ['Chatwoot agent API token', 'Account/inbox mapping'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['CHATWOOT_API_ENABLED default off'],
    ownerDecisions: ['Inbox authorization per tenant'],
    activationProcedure: 'Create ChatwootTenantMapping → sync inboxes/conversations via chatwoot-sync-service.',
    rollbackProcedure: 'Disable CHATWOOT_API_ENABLED; revoke mapping.',
  },
  {
    integration: 'Twilio SMS / Resend email',
    provider: 'Twilio + Resend',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'COMMUNICATIONS_OUTBOUND_ENABLED',
      'SMS_SEND_ENABLED',
      'EMAIL_SEND_ENABLED',
      'TWILIO_ADAPTER_ENABLED',
      'RESEND_TRANSPORT_ENABLED',
      'WALLET_*',
    ],
    externalPermissions: ['Twilio account SID/auth token', 'Resend API key', 'Verified sending domains'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['All send flags default off'],
    ownerDecisions: ['Carrier A2P/10DLC registration', 'HIPAA/PHI policy for email content'],
    activationProcedure:
      'Wallet funded → consent gates → enable adapter flags → use reconcileCommsDispatchDeliveryStatus with providerMessageRef (mock transport in test; live status fetch requires live transport authorization).',
    rollbackProcedure: 'Disable SMS_SEND_ENABLED and EMAIL_SEND_ENABLED.',
  },
  {
    integration: 'Customer AI model inference (Groq)',
    provider: 'Groq (owner-approved Batch 2)',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'CUSTOMER_AI_EXECUTION_ENABLED',
      'CUSTOMER_AI_PILOT_TEST_SYNTHETIC',
      'CUSTOMER_AI_MODEL_PROVIDER_KEY=groq',
      'CUSTOMER_AI_MODEL_ID',
      'CUSTOMER_AI_MAX_OUTPUT_TOKENS',
      'CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED',
      'GROQ_API_KEY',
      'CUSTOMER_AI_GROQ_INPUT_SUBUNITS_PER_1K',
      'CUSTOMER_AI_GROQ_OUTPUT_SUBUNITS_PER_1K',
      'GROQ_HTTP_TRANSPORT_MOCK_ENABLED',
      'AI_WORKFORCE_EXECUTION_DURABLE_ENABLED',
    ],
    externalPermissions: ['Groq API key', 'Approved model ID list'],
    oauthApprovals: [],
    migrationDependencies: ['20261206200000_int_gap_ai_workforce_durable (not applied)'],
    featureFlags: ['Live inference blocked without CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED; default off'],
    ownerDecisions: ['Owner approved Groq 2026-12-07; budget ceilings and staging activation'],
    activationProcedure:
      'Configure GROQ_API_KEY → set CUSTOMER_AI_MODEL_ID → enable durable worker flags in staging → authorize CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED last.',
    rollbackProcedure: 'Disable CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED and CUSTOMER_AI_EXECUTION_ENABLED.',
  },
  {
    integration: 'Commerce payment processor (Stripe)',
    provider: 'Stripe (owner-approved Batch 2)',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'COMMERCE_BACKEND_ENABLED',
      'COMMERCE_CHECKOUT_ENABLED',
      'COMMERCE_LIVE_PROVIDER_ENABLED',
      'COMMERCE_SUBSCRIPTION_PROVIDER_ENABLED',
      'COMMERCE_WEBHOOK_PROCESSING_ENABLED',
      'COMMERCE_WALLET_MINT_ENABLED',
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'STRIPE_CHECKOUT_SUCCESS_URL',
      'STRIPE_CHECKOUT_CANCEL_URL',
      'STRIPE_HTTP_TRANSPORT_MOCK_ENABLED',
    ],
    externalPermissions: ['Stripe merchant account (test/live modes)', 'Webhook signing secret', 'Checkout URLs'],
    oauthApprovals: [],
    migrationDependencies: ['Commerce11 foundation migration (historical, verify ledger)'],
    featureFlags: ['COMMERCE_LIVE_PROVIDER_ENABLED default off; no real charges in source CI'],
    ownerDecisions: ['Owner approved Stripe 2026-12-07; POLICY-SUB-001 entitlement mapping unchanged'],
    activationProcedure:
      'Configure Stripe test keys → map catalog price refs → enable COMMERCE_WEBHOOK_PROCESSING_ENABLED → enable live provider in staging only → verify webhook + wallet mint with test events.',
    rollbackProcedure: 'Disable COMMERCE_LIVE_PROVIDER_ENABLED and COMMERCE_WEBHOOK_PROCESSING_ENABLED.',
  },
]

/** Post-launch only (owner decisions 2026-12-07). Not launch activation requirements. */
export const FUTURE_INCLUSION_ACTIVATION_MANIFEST: IntegrationActivationRow[] = [
  {
    integration: 'Domain registration and transfers',
    provider: 'Deferred — neutral registrar adapter (vendor unselected)',
    sourceStatus: 'DEFERRED',
    envVars: ['COMMERCE_PROVISIONING_ENABLED', 'COMMERCE_MOCK_PROVISIONING_ENABLED'],
    externalPermissions: ['Registrar API credentials (not authorized pre-launch)'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['No live registrar egress without post-launch owner gate'],
    ownerDecisions: ['Approve registrar vendor and domain automation policy post-launch'],
    activationProcedure:
      'Post-launch: select registrar → connect neutral adapter → verify transfer/register reconciliation with commerce PREPARED state.',
    rollbackProcedure: 'Disable COMMERCE_PROVISIONING_ENABLED; revoke registrar credentials.',
  },
  {
    integration: 'Customer website hosting automation',
    provider: 'Deferred — neutral hosting control-plane adapter (vendor unselected)',
    sourceStatus: 'DEFERRED',
    envVars: ['COMMERCE_PROVISIONING_ENABLED', 'COMMERCE_MOCK_PROVISIONING_ENABLED'],
    externalPermissions: ['Hosting control panel API (not authorized pre-launch)'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['No live hosting automation without post-launch owner gate'],
    ownerDecisions: ['Approve hosting vendor and provisioning runbooks post-launch'],
    activationProcedure:
      'Post-launch: map managed sites to hosting accounts → enable provisioning flag → reconcile ACTIVE evidence.',
    rollbackProcedure: 'Disable COMMERCE_PROVISIONING_ENABLED.',
  },
  {
    integration: 'Business email hosting and mailbox provisioning',
    provider: 'Deferred — neutral mailbox/hosted-email adapter (vendor unselected)',
    sourceStatus: 'DEFERRED',
    envVars: ['COMMERCE_PROVISIONING_ENABLED', 'COMMERCE_MOCK_PROVISIONING_ENABLED'],
    externalPermissions: ['Mailbox provisioning API (not authorized pre-launch)'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['No live mailbox provisioning without post-launch owner gate'],
    ownerDecisions: ['Approve business email vendor and mailbox policy post-launch'],
    activationProcedure:
      'Post-launch: DNS + mailbox API → verify sending domain alignment with Resend/Twilio policies separately.',
    rollbackProcedure: 'Disable COMMERCE_PROVISIONING_ENABLED.',
  },
  {
    integration: 'Google Analytics 4 live production activation',
    provider: 'Google OAuth + Analytics Data API',
    sourceStatus: 'DEFERRED',
    envVars: [
      'SEO_GOOGLE_OAUTH_ENABLED',
      'SEO_GOOGLE_OAUTH_PROPERTY_DISCOVERY_LIVE_TRANSPORT_ENABLED',
      'SEO_GA4_API_ENABLED',
      'ANALYTICS_INGESTION_ENABLED',
      'ANALYTICS_PROVIDER_FETCH_ENABLED',
      'ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED',
      'WORKFLOW_EXTERNAL_EFFECTS_ENABLED',
    ],
    externalPermissions: ['GA4 property access', 'Google OAuth app verification'],
    oauthApprovals: ['Google OAuth app verification'],
    migrationDependencies: [],
    featureFlags: ['Live transport flags remain off until post-launch owner authorization'],
    ownerDecisions: ['Post-launch production egress and property mapping sign-off'],
    activationProcedure:
      'Launch ships flag-gated source only; post-launch owner enables GA4 live transport in staging then production.',
    rollbackProcedure: 'Disable ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED and WORKFLOW_EXTERNAL_EFFECTS_ENABLED.',
  },
  {
    integration: 'Google Search Console live production activation',
    provider: 'Google OAuth + Search Console API',
    sourceStatus: 'DEFERRED',
    envVars: [
      'SEO_GOOGLE_OAUTH_ENABLED',
      'SEO_GSC_API_ENABLED',
      'ANALYTICS_INGESTION_ENABLED',
      'ANALYTICS_PROVIDER_FETCH_ENABLED',
      'ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED',
      'WORKFLOW_EXTERNAL_EFFECTS_ENABLED',
    ],
    externalPermissions: ['searchconsole.readonly', 'Verified site property'],
    oauthApprovals: ['Google OAuth app verification'],
    migrationDependencies: [],
    featureFlags: ['Live transport flags remain off until post-launch owner authorization'],
    ownerDecisions: ['Post-launch production egress for verified properties'],
    activationProcedure: 'Enable GSC live transport after OAuth connections verified in staging.',
    rollbackProcedure: 'Disable ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED.',
  },
  {
    integration: 'Google Business Profile live production activation',
    provider: 'Google OAuth + Business Profile Performance API',
    sourceStatus: 'DEFERRED',
    envVars: [
      'SEO_GOOGLE_OAUTH_ENABLED',
      'SEO_GOOGLE_OAUTH_PROPERTY_DISCOVERY_LIVE_TRANSPORT_ENABLED',
      'SEO_GBP_API_ENABLED',
      'ANALYTICS_INGESTION_ENABLED',
      'ANALYTICS_PROVIDER_FETCH_ENABLED',
      'ANALYTICS_GBP_LIVE_TRANSPORT_ENABLED',
      'WORKFLOW_EXTERNAL_EFFECTS_ENABLED',
    ],
    externalPermissions: ['business.manage performance metrics'],
    oauthApprovals: ['Google OAuth app verification + GBP API access'],
    migrationDependencies: [],
    featureFlags: ['Live transport flags remain off until post-launch owner authorization'],
    ownerDecisions: ['Post-launch GBP location ownership verification'],
    activationProcedure: 'Connect GBP location → enable GBP transport → run ingest in staging first.',
    rollbackProcedure: 'Disable ANALYTICS_GBP_LIVE_TRANSPORT_ENABLED.',
  },
  {
    integration: 'Licensed keyword rank data',
    provider: 'Deferred — DataForSEO, Semrush, Ahrefs, Moz (no vendor selected)',
    sourceStatus: 'DEFERRED',
    envVars: ['SEO_RANK_PROVIDER_ENABLED', 'SEO_RANK_PROVIDER_KEY'],
    externalPermissions: ['Paid rank API subscription (not authorized pre-launch)'],
    oauthApprovals: [],
    migrationDependencies: [],
    featureFlags: ['SEO_RANK_PROVIDER_ENABLED default off; remain off until post-launch owner gate'],
    ownerDecisions: [
      'Defer all paid keyword-ranking integrations until after launch',
      'Preserve provider-neutral contract stub only; no purchase or activation pre-launch',
    ],
    activationProcedure:
      'Post-launch only: owner selects vendor → subscribe → configure neutral adapter → enable SEO_RANK_PROVIDER_* flags in non-production first.',
    rollbackProcedure: 'Disable SEO_RANK_PROVIDER_ENABLED; revoke API credentials.',
  },
]