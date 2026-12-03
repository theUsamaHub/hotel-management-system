import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import * as c from '../controllers/site.js';
import * as v from '../validators/site.js';

const router = Router();
const admin = [protect, authorize('admin')];
const inquiryLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 8, standardHeaders: 'draft-8', legacyHeaders: false });
const chatLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: 'draft-8', legacyHeaders: false });

router.get('/public/hotels', validate(v.publicHotels), asyncHandler(c.publicHotels));
router.get('/public/room-types', validate(v.publicCatalog), asyncHandler(c.publicRoomTypes));
router.get('/public/room-photos/:id', validate(v.publicPhoto), asyncHandler(c.publicRoomPhoto));
router.get('/public/services', validate(v.publicCatalog), asyncHandler(c.publicServices));
router.get('/public/content/:kind', validate(v.publicContent), asyncHandler(c.publicContent));
router.get('/public/testimonials', validate(v.publicFeedback), asyncHandler(c.publicTestimonials));
router.post('/public/inquiries', inquiryLimit, validate(v.inquiryCreate), asyncHandler(c.createInquiry));
router.post('/public/chat', chatLimit, validate(v.chatCreate), asyncHandler(c.publicChat));

router.get('/site-content', ...admin, validate(v.contentList), asyncHandler(c.listContent));
router.post('/site-content', ...admin, validate(v.contentCreate), asyncHandler(c.createContent));
router.put('/site-content/:id', ...admin, validate(v.contentUpdate), asyncHandler(c.updateContent));
router.delete('/site-content/:id', ...admin, validate(v.contentDelete), asyncHandler(c.deleteContent));
router.get('/site-inquiries', ...admin, validate(v.inquiryList), asyncHandler(c.listInquiries));
router.patch('/site-inquiries/:id/status', ...admin, validate(v.inquiryStatus), asyncHandler(c.updateInquiryStatus));

export default router;
