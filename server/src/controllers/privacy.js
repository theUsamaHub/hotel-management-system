import User from '../models/User.js';
import Session from '../models/Session.js';
import AuditEvent from '../models/AuditEvent.js';
import GuestProfile from '../models/GuestProfile.js';
import Reservation from '../models/Reservation.js';
import Stay from '../models/Stay.js';
import ServiceRequest from '../models/ServiceRequest.js';
import GuestFeedback from '../models/GuestFeedback.js';
import Notification from '../models/Notification.js';
import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import SiteInquiry from '../models/SiteInquiry.js';
import ApiError from '../utils/ApiError.js';
import { audit } from '../utils/audit.js';
import { clearCookies } from '../utils/generateToken.js';
import { storageFor } from '../storage/index.js';

const today = () => new Date().toISOString().slice(0, 10);
const REMOVED = 'Deleted guest';

// Everything the hotel holds about the signed-in person, as one JSON download.
export async function exportData(req, res) {
  const id = req.user._id;
  const user = await User.findById(id).lean();
  const stays = await Stay.find({ owner: id }).lean();
  const stayIds = stays.map((stay) => stay._id);
  const [guestProfiles, reservations, serviceRequests, feedback, invoices, payments, notifications, activity] = await Promise.all([
    GuestProfile.find({ user: id }).lean(),
    Reservation.find({ owner: id }).lean(),
    ServiceRequest.find({ owner: id }).lean(),
    GuestFeedback.find({ guest: id }).lean(),
    Invoice.find({ stay: { $in: stayIds } }).lean(),
    Payment.find({ stay: { $in: stayIds } }).select('amount currency method reference createdAt stay').lean(),
    Notification.find({ recipient: id }).lean(),
    AuditEvent.find({ actor: id }).select('action target createdAt').sort({ createdAt: 1 }).lean(),
  ]);
  await audit(req, 'account.data_export', id);
  res.set('Content-Disposition', `attachment; filename="luxurystay-my-data-${today()}.json"`);
  res.json({
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email, role: user.role, emailVerified: user.emailVerified, createdAt: user.createdAt },
    guestProfiles, reservations, stays, serviceRequests, feedback, invoices, payments, notifications, activity,
  });
}

// Guests may erase their account. Hotel records stay for operations and accounting, without personal details.
export async function deleteAccount(req, res) {
  if (req.user.role !== 'user') throw new ApiError(403, 'Staff and admin accounts are removed by an administrator');
  const user = await User.findById(req.user._id).select('+password +avatar');
  if (!user || !(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  const id = user._id;
  if (await Stay.exists({ owner: id, status: 'active' }) || await Reservation.exists({ owner: id, $or: [{ status: 'checked_in' }, { status: { $in: ['pending', 'confirmed'] }, checkOut: { $gt: today() } }] })) {
    throw new ApiError(409, 'Cancel upcoming reservations and complete any current stay before deleting your account');
  }
  const blank = { name: REMOVED, email: `deleted-${id}@deleted.invalid`, phone: 'removed' };
  await GuestProfile.updateMany({ user: id }, { $set: { ...blank, preferences: '', user: null } });
  await Reservation.updateMany({ owner: id }, { $set: { contact: blank, notes: '', owner: null } });
  await Stay.updateMany({ owner: id }, { $set: { owner: null } });
  await ServiceRequest.updateMany({ owner: id }, { $set: { owner: null, notes: '' } });
  await GuestFeedback.updateMany({ guest: id }, { $set: { comment: 'Comment removed at the guest’s request.', publiclyVisible: false } });
  await Notification.deleteMany({ recipient: id });
  await SiteInquiry.deleteMany({ email: user.email });
  await AuditEvent.updateMany({ actor: id }, { $set: { 'actorSnapshot.name': REMOVED } });
  await audit({ ...req, user: { _id: id, name: REMOVED, role: 'user' } }, 'account.deleted', id);
  await Session.deleteMany({ user: id });
  await User.deleteOne({ _id: id });
  if (user.avatar) await storageFor(user.avatar.provider).remove(user.avatar.key).catch(() => {});
  clearCookies(res);
  res.json({ success: true, message: 'Your account has been deleted' });
}
