import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../api/index.js';

export function usePublicHotels() {
  return useQuery({ queryKey: ['public-hotels'], queryFn: () => publicApi.hotels() });
}

export function usePublicHotel(selectedId = '') {
  const hotelsQuery = usePublicHotels();
  const hotels = hotelsQuery.data?.hotels || [];
  const hotel = hotels.find((item) => item._id === selectedId) || hotels[0] || null;
  return { hotels, hotel, hotelsQuery };
}

export function usePublicRoomTypes(hotelId) {
  return useQuery({
    queryKey: ['public-room-types', hotelId],
    queryFn: () => publicApi.roomTypes({ hotel: hotelId }),
    enabled: Boolean(hotelId),
  });
}

export function usePublicServices(hotelId) {
  return useQuery({
    queryKey: ['public-services', hotelId],
    queryFn: () => publicApi.services({ hotel: hotelId }),
    enabled: Boolean(hotelId),
  });
}

export function useSiteContent(kind, slug) {
  return useQuery({
    queryKey: ['public-content', kind, slug || 'all'],
    queryFn: () => publicApi.content(kind, slug ? { slug } : undefined),
  });
}

export function usePublicTestimonials(hotelId) {
  return useQuery({
    queryKey: ['public-testimonials', hotelId],
    queryFn: () => publicApi.testimonials({ hotel: hotelId }),
    enabled: Boolean(hotelId),
  });
}
