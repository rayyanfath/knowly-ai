import { z } from "zod";

export const documentStatus = z.enum(["uploading", "processing", "ready", "failed"]);
export type DocumentStatus = z.infer<typeof documentStatus>;

export const documentSchema = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  status: documentStatus,
  size_bytes: z.number(),
  page_count: z.number().nullable(),
  chunk_count: z.number(),
  error_message: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type DocumentItem = z.infer<typeof documentSchema>;

export const documentListSchema = z.object({
  items: z.array(documentSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
});

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  tier: z.string().optional().default("free"),
  credits_balance: z.number().optional().default(50),
  credits_total: z.number().optional().default(50),
  subscription_status: z.string().optional().default("active"),
  subscription_period_end: z.string().nullable().optional(),
});
export type User = z.infer<typeof userSchema>;

export const subscriptionInfoSchema = z.object({
  tier: z.string(),
  credits_balance: z.number(),
  credits_total: z.number(),
  is_unlimited: z.boolean(),
  subscription_status: z.string(),
  subscription_period_end: z.string().nullable(),
  plan_name: z.string(),
  features: z.array(z.string()),
});
export type SubscriptionInfo = z.infer<typeof subscriptionInfoSchema>;

export const upgradeSubscriptionSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  subscription: subscriptionInfoSchema,
});
export type UpgradeSubscriptionResult = z.infer<typeof upgradeSubscriptionSchema>;

export const invoiceSchema = z.object({
  id: z.string(),
  tier: z.string(),
  amount: z.number(),
  currency: z.string(),
  billing_cycle: z.string(),
  status: z.string(),
  created_at: z.string(),
});
export type InvoiceItem = z.infer<typeof invoiceSchema>;

export const usageStatsSchema = z.object({
  questions_today: z.number(),
  uploads_this_month: z.number(),
  credits_balance: z.number(),
  credits_total: z.number(),
  limits: z.object({
    credits_per_month: z.number(),
    max_uploads_per_month: z.number(),
    max_file_size_mb: z.number(),
    max_pages_per_pdf: z.number(),
    max_documents_total: z.number(),
    chat_history_days: z.number(),
    multi_pdf_workspace: z.number(),
    can_export: z.boolean(),
    can_compare_docs: z.boolean(),
    priority_level: z.string(),
    support_level: z.string(),
  }),
});
export type UsageStats = z.infer<typeof usageStatsSchema>;

export const tokenSchema = z.object({ access_token: z.string() });
export const oauthUrlSchema = z.object({ url: z.string() });
export const googleUrlSchema = oauthUrlSchema;

export const citationSchema = z.object({
  source_id: z.string(),
  chunk_id: z.string(),
  document_id: z.string(),
  document_name: z.string(),
  page_number: z.number().int().min(1),
  snippet: z.string(),
});
export type Citation = z.infer<typeof citationSchema>;

export const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  citations: z.array(citationSchema),
  created_at: z.string().nullable(),
});
export type ChatMessage = z.infer<typeof messageSchema>;

export const sessionSchema = z.object({
  id: z.string().uuid(),
  document_id: z.string().uuid(),
  title: z.string(),
  created_at: z.string(),
});
export type ChatSession = z.infer<typeof sessionSchema>;

export const sendMessageSchema = z.object({
  user_message: messageSchema,
  assistant_message: messageSchema,
});

export const errorBodySchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const apiKeyItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  key_prefix: z.string(),
  last_used_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  revoked_at: z.string().nullable().optional(),
  created_at: z.string(),
});
export type ApiKeyItem = z.infer<typeof apiKeyItemSchema>;

export const createApiKeyResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  key_prefix: z.string(),
  api_key: z.string(),
  expires_at: z.string().nullable().optional(),
  created_at: z.string(),
});
export type CreateApiKeyResult = z.infer<typeof createApiKeyResponseSchema>;
