import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  hotel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', default: null },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 4000 },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  resolvedAt: Date,
}, { timestamps: true });

schema.index({ status: 1, createdAt: -1 });
schema.index({ hotel: 1, createdAt: -1 });

export default mongoose.model('SiteInquiry', schema);
