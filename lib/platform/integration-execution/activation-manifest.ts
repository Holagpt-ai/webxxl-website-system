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
    integration: 'Google Search Console ingest',
    provider: 'Google OAuth + Search Console API',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'SEO_GOOGLE_OAUTH_ENABLED',
      'SEO_GSC_API_ENABLED',
      'ANALYTICS_INGESTION_ENABLED',
      'ANALYTICS_PROVIDER_FETCH_ENABLED',
      'ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED',
      'WORKFLOW_EXTERNAL_EFFECTS_ENABLED',
    ],
    externalPermissions: ['searchconsole.readonly', 'Verified site property'],
    oauthApprovals: ['Google OAuth app verification (YouTube/user-data scopes as applicable)'],
    migrationDependencies: [],
    featureFlags: ['All env vars above default off'],
    ownerDecisions: ['Authorize live Google egress in production'],
    activationProcedure:
      'Connect tenant via Google OAuth vault → verify SiteAnalyticsConnection → enable flags in staging → run provider sync job → confirm SeoMetricObservation provenance.',
    rollbackProcedure: 'Disable ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED and WORKFLOW_EXTERNAL_EFFECTS_ENABLED; revoke tenant connection.',
  },
  {
    integration: 'Google Analytics 4 ingest',
    provider: 'Google OAuth + Analytics Data API',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'SEO_GOOGLE_OAUTH_ENABLED',
      'SEO_GOOGLE_OAUTH_PROPERTY_DISCOVERY_LIVE_TRANSPORT_ENABLED',
      'SEO_GA4_API_ENABLED',
      'ANALYTICS_INGESTION_ENABLED',
      'ANALYTICS_PROVIDER_FETCH_ENABLED',
      'ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED',
      'WORKFLOW_EXTERNAL_EFFECTS_ENABLED',
    ],
    externalPermissions: ['analytics.readonly', 'GA4 property access'],
    oauthApprovals: ['Google OAuth app verification'],
    migrationDependencies: [],
    featureFlags: ['ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED default off'],
    ownerDecisions: ['Confirm GA4 property mapping per managed site'],
    activationProcedure: 'Same as GSC with GA4 connection + ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED.',
    rollbackProcedure: 'Disable ANALYTICS_GA4_LIVE_TRANSPORT_ENABLED; mark connection dataState stale.',
  },
  {
    integration: 'Google Business Profile ingest',
    provider: 'Google OAuth + Business Profile Performance API',
    sourceStatus: 'IMPLEMENTED',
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
    featureFlags: ['ANALYTICS_GBP_LIVE_TRANSPORT_ENABLED default off'],
    ownerDecisions: ['Business location ownership verification'],
    activationProcedure: 'Connect GBP location ref → enable GBP transport flag → run ingest.',
    rollbackProcedure: 'Disable ANALYTICS_GBP_LIVE_TRANSPORT_ENABLED.',
  },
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
    integration: 'Customer AI model inference',
    provider: 'Owner-selected LLM (not chosen in source)',
    sourceStatus: 'PARTIAL',
    envVars: [
      'CUSTOMER_AI_EXECUTION_ENABLED',
      'CUSTOMER_AI_PILOT_TEST_SYNTHETIC',
      'CUSTOMER_AI_MODEL_PROVIDER_KEY',
      'CUSTOMER_AI_MODEL_ID',
      'CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED',
      'AI_WORKFORCE_EXECUTION_DURABLE_ENABLED',
    ],
    externalPermissions: ['Paid model API credentials'],
    oauthApprovals: [],
    migrationDependencies: ['20261206200000_int_gap_ai_workforce_durable (not applied)'],
    featureFlags: ['Live inference blocked without CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED'],
    ownerDecisions: ['Select and authorize model vendor + budget ceilings'],
    activationProcedure: 'Apply migration → enable durable execution → authorize vendor → enable live inference flag.',
    rollbackProcedure: 'Disable CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED and CUSTOMER_AI_EXECUTION_ENABLED.',
  },
  {
    integration: 'Commerce payment processor',
    provider: 'Unselected (Stripe/Paddle/Lemon Squeezy stubs only)',
    sourceStatus: 'IMPLEMENTED',
    envVars: [
      'COMMERCE_BACKEND_ENABLED',
      'COMMERCE_CHECKOUT_ENABLED',
      'COMMERCE_LIVE_PROVIDER_ENABLED',
      'COMMERCE_WEBHOOK_PROCESSING_ENABLED',
      'COMMERCE_WALLET_MINT_ENABLED',
    ],
    externalPermissions: ['Processor merchant account', 'Webhook signing secret'],
    oauthApprovals: [],
    migrationDependencies: ['Commerce11 foundation migration (historical, verify ledger)'],
    featureFlags: ['COMMERCE_LIVE_PROVIDER_ENABLED default off'],
    ownerDecisions: ['Payment processor selection'],
    activationProcedure: 'Select processor → configure adapter → enable live provider → webhook endpoint.',
    rollbackProcedure: 'Disable COMMERCE_LIVE_PROVIDER_ENABLED; keep mock/disabled checkout.',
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