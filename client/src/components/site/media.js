// Image helpers for the public website. Room types carry their own ordered
// photo gallery (`images`, managed in Hotel operations → Room types). Rooms
// without photos fall back to the hotel's image library in a stable way
// (same room → same picture on every page). Services have no photos yet.
import { baseURL } from '../../api/client.js';

/** Built-in hotel photos that can be attached to a room type. */
export const SITE_PHOTOS = [
  '/images/room-suite.jpg', '/images/deluxe-room.jpg', '/images/interior-1.jpg', '/images/interior-2.jpg',
  '/images/interior-3.jpg', '/images/interior-4.jpg', '/images/about-1.jpg', '/images/about-2.jpg',
  '/images/view-1.jpg', '/images/view-2.jpg', '/images/hero-hotel.jpg', '/images/hotel-exterior.jpg',
  '/images/spa-wellness.jpg', '/images/fine-dining.jpg', '/images/concierge.jpg',
];

/**
 * Turns a stored photo reference into a URL. Uploaded photos ("media:<id>")
 * are served publicly through /public/room-photos once a room uses them;
 * pass `{ staff: true }` in the dashboard to read them from the private
 * media library instead (works before the room is saved).
 */
export function photoUrl(ref, { staff = false } = {}) {
  if (!ref?.startsWith('media:')) return ref;
  const id = ref.slice(6);
  return staff ? `${baseURL}/media/${id}/file` : `${baseURL}/public/room-photos/${id}`;
}

const ROOM_IMAGES = [
  '/images/room-suite.jpg',
  '/images/deluxe-room.jpg',
  '/images/interior-1.jpg',
  '/images/about-1.jpg',
  '/images/interior-4.jpg',
  '/images/interior-3.jpg',
  '/images/view-1.jpg',
];

const SERVICE_RULES = [
  [/din|food|breakfast|restaurant|meal|room service|bar|cafe|coffee/, '/images/fine-dining.jpg'],
  [/spa|massage|wellness|pool|gym|fitness|sauna/, '/images/spa-wellness.jpg'],
  [/transport|airport|pick|drop|car|taxi|shuttle|transfer/, '/images/hotel-exterior.jpg'],
  [/laundry|clean|iron|dry/, '/images/interior-2.jpg'],
  [/concierge|tour|wake|guide|ticket/, '/images/concierge.jpg'],
];
const SERVICE_FALLBACK = ['/images/concierge.jpg', '/images/view-2.jpg', '/images/interior-2.jpg', '/images/about-2.jpg'];

export const roomImage = (index = 0) => ROOM_IMAGES[Math.abs(index) % ROOM_IMAGES.length];

export const roomGallery = (index = 0) => [0, 1, 2].map((offset) => roomImage(index + offset * 2));

/** Index of a room type inside the API list (sorted by rate) so images stay stable. */
export const roomIndex = (roomTypes = [], id) => Math.max(0, roomTypes.findIndex((room) => room._id === id));

/** A room's photos in display order (cover first); falls back to the shared library. */
export function roomPhotos(room, roomTypes = [], count = 6) {
  if (room?.images?.length) return room.images.map((ref) => photoUrl(ref));
  const index = roomIndex(roomTypes, room?._id);
  return Array.from({ length: count }, (_, k) => roomImage(index + k));
}

export function serviceImage(service, index = 0) {
  const text = `${service?.name || ''} ${service?.description || ''}`.toLowerCase();
  const match = SERVICE_RULES.find(([pattern]) => pattern.test(text));
  return match ? match[1] : SERVICE_FALLBACK[index % SERVICE_FALLBACK.length];
}
