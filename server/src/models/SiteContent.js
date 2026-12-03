import mongoose from 'mongoose';

export const SITE_CONTENT_KINDS = ['home', 'about', 'team', 'news', 'faq'];

const schema = new mongoose.Schema({
  kind: { type: String, enum: SITE_CONTENT_KINDS, required: true },
  slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  summary: { type: String, trim: true, maxlength: 500, default: '' },
  body: { type: String, trim: true, maxlength: 10000, default: '' },
  image: { type: String, trim: true, maxlength: 500, default: '' },
  category: { type: String, trim: true, maxlength: 100, default: '' },
  role: { type: String, trim: true, maxlength: 80, default: '' },
  sortOrder: { type: Number, min: -1000, max: 10000, default: 0 },
  isPublished: { type: Boolean, default: false },
  publishedAt: { type: Date, default: Date.now },
}, { timestamps: true });

schema.index({ kind: 1, slug: 1 }, { unique: true });
schema.index({ kind: 1, isPublished: 1, sortOrder: 1, publishedAt: -1 });

export default mongoose.model('SiteContent', schema);
