import { z } from 'zod';
import { paginationQuery, idParams } from './user.js';
import { SITE_CONTENT_KINDS } from '../models/SiteContent.js';

const id = idParams.shape.id;
const text = (max) => z.string().trim().min(1).max(max);
const kind = z.enum(SITE_CONTENT_KINDS);

const contentFields = z.object({
  kind,
  slug: z.string().trim().toLowerCase().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: text(180),
  summary: z.string().trim().max(500).default(''),
  body: z.string().trim().max(10000).default(''),
  image: z.string().trim().max(500).default(''),
  category: z.string().trim().max(100).default(''),
  role: z.string().trim().max(80).default(''),
  sortOrder: z.number().int().min(-1000).max(10000).default(0),
  isPublished: z.boolean().default(false),
}).strict();

export const publicHotels = z.object({ query: z.object({ search: z.string().trim().max(100).optional() }).strict() });
export const publicPhoto = z.object({ params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }) });
export const publicCatalog = z.object({ query: z.object({ hotel: id }).strict() });
export const publicContent = z.object({
  params: z.object({ kind }),
  query: z.object({ slug: z.string().trim().toLowerCase().max(120).optional() }).strict(),
});
export const publicFeedback = z.object({ query: z.object({ hotel: id }).strict() });
export const inquiryCreate = z.object({ body: z.object({
  hotel: id.optional(),
  name: text(80).min(2),
  email: z.string().trim().toLowerCase().email().max(254),
  subject: text(120),
  message: text(4000),
}).strict() });
const chatMessage = z.object({ role: z.enum(['user', 'model']), text: text(2000) }).strict();
export const chatCreate = z.object({ body: z.object({
  hotel: id.optional(),
  messages: z.array(chatMessage).min(1).max(12).refine((messages) =>
    messages[0]?.role === 'user' && messages.at(-1)?.role === 'user' &&
    messages.every((message, index) => index === 0 || message.role !== messages[index - 1].role),
  'Messages must alternate and end with a user question'),
}).strict() });

export const contentList = z.object({ query: paginationQuery.extend({ kind: kind.optional(), search: z.string().trim().max(120).optional() }).strict() });
export const contentCreate = z.object({ body: contentFields });
export const contentUpdate = z.object({ params: idParams, body: contentFields });
export const contentDelete = z.object({ params: idParams });
export const inquiryList = z.object({ query: paginationQuery.extend({ status: z.enum(['open', 'resolved']).optional(), search: z.string().trim().max(120).optional() }).strict() });
export const inquiryStatus = z.object({ params: idParams, body: z.object({ status: z.enum(['open', 'resolved']) }).strict() });
