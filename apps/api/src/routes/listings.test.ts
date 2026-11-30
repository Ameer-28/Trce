import { describe, expect, it, vi } from 'vitest';
import { bearer, createTestApp } from '../test/helpers.js';
import { garmentRepository, type GarmentDetail } from '../repositories/garment-repository.js';
import {
  listingRepository,
  type ExchangeRequestWithDetails,
  type ListingRow,
  type ListingWithGarment,
} from '../repositories/listing-repository.js';

describe('Listings & Exchange Requests Route (/v1/listings & /v1/exchange-requests)', () => {
  const app = createTestApp();
  const mockOwnerId = 'owner_usr_1';
  const mockRequesterId = 'requester_usr_2';

  const ownerHeaders = {
    Authorization: bearer('consumer', mockOwnerId),
    'Content-Type': 'application/json',
  };

  const requesterHeaders = {
    Authorization: bearer('consumer', mockRequesterId),
    'Content-Type': 'application/json',
  };

  const sampleWearableGarment: GarmentDetail = {
    id: '123e4567-e89b-12d3-a456-426614174001',
    public_code: 'TR-3K9M2P4X',
    owner_id: mockOwnerId,
    name: 'Jaket Denim Vintage',
    category: 'outerwear',
    size: 'L',
    color: 'Biru',
    condition: 'wearable',
    composition_source: 'label',
    fiber_class: 'cellulose_pure',
    verified_at: null,
    verified_by: null,
    status: 'active',
    note: null,
    photo_path: null,
    label_photo_path: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
    deleted_at: null,
    fibers: [
      { garment_id: '123e4567-e89b-12d3-a456-426614174001', fiber_type: 'cotton', percentage: 100 },
    ],
    custody_events: [],
  };

  const sampleListing: ListingRow = {
    id: 'listing_abc_1',
    garment_id: sampleWearableGarment.id,
    owner_id: mockOwnerId,
    type: 'swap',
    description: 'Bisa ditukar dengan jaket ukuran XL',
    city: 'Bandung',
    status: 'open',
    created_at: '2026-11-19T01:00:00.000Z',
    updated_at: '2026-11-19T01:00:00.000Z',
  };

  const sampleListingWithGarment: ListingWithGarment = {
    ...sampleListing,
    garment: sampleWearableGarment,
    owner: {
      display_name: 'Budi Denim',
      city: 'Bandung',
    },
  };

  const sampleRequest: ExchangeRequestWithDetails = {
    id: 'request_xyz_1',
    listing_id: sampleListing.id,
    requester_id: mockRequesterId,
    message: 'Halo, saya ada jaket corduroy untuk ditukar.',
    status: 'pending',
    created_at: '2026-11-19T02:00:00.000Z',
    resolved_at: null,
    requester: {
      id: mockRequesterId,
      display_name: 'Siti Sirkular',
      city: 'Jakarta Selatan',
    },
    listing: {
      ...sampleListing,
      garment: sampleWearableGarment,
    },
  };

  describe('POST /v1/listings (FR-040)', () => {
    it('returns 401 when unauthorized', async () => {
      const res = await app.request('/v1/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(401);
    });

    it('rejects listing creation if garment is not wearable (e.g. repairable)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce({
        ...sampleWearableGarment,
        condition: 'repairable',
      });

      const res = await app.request('/v1/listings', {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({
          garment_id: sampleWearableGarment.id,
          type: 'swap',
          city: 'Bandung',
        }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('kondisi layak pakai');
    });

    it('rejects listing creation if garment status is not active (already listed)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce({
        ...sampleWearableGarment,
        status: 'listed',
      });

      const res = await app.request('/v1/listings', {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({
          garment_id: sampleWearableGarment.id,
          type: 'swap',
          city: 'Bandung',
        }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('tidak dapat dipasang');
    });

    it('creates listing successfully for active wearable garment', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(sampleWearableGarment);
      vi.spyOn(listingRepository, 'createListing').mockResolvedValueOnce(sampleListing);

      const res = await app.request('/v1/listings', {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({
          garment_id: sampleWearableGarment.id,
          type: 'swap',
          city: 'Bandung',
          description: 'Bisa ditukar dengan jaket ukuran XL',
        }),
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.id).toBe('listing_abc_1');
      expect(json.data.type).toBe('swap');
    });
  });

  describe('GET /v1/listings (FR-041)', () => {
    it('returns public listings without authentication', async () => {
      vi.spyOn(listingRepository, 'findListings').mockResolvedValueOnce({
        items: [sampleListingWithGarment],
        total: 1,
      });

      const res = await app.request('/v1/listings?type=swap');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toHaveLength(1);
      expect(json.data[0].city).toBe('Bandung');
      expect(json.data[0].garment.name).toBe('Jaket Denim Vintage');
    });

    it('attaches signed garment photo_url when photo_path is present', async () => {
      vi.spyOn(listingRepository, 'findListings').mockResolvedValueOnce({
        items: [
          {
            ...sampleListingWithGarment,
            garment: {
              ...sampleListingWithGarment.garment,
              photo_path: 'garments/demo-photo.jpg',
            },
          },
        ],
        total: 1,
      });
      const signedSpy = vi
        .spyOn(garmentRepository, 'createSignedPhotoUrl')
        .mockResolvedValueOnce('https://signed.example.com/demo-photo.jpg');

      const res = await app.request('/v1/listings');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(signedSpy).toHaveBeenCalledWith('garments/demo-photo.jpg', 3600);
      expect(json.data[0].garment.photo_url).toBe('https://signed.example.com/demo-photo.jpg');
    });
  });

  describe('GET /v1/listings/my', () => {
    it('requires authentication', async () => {
      const res = await app.request('/v1/listings/my');
      expect(res.status).toBe(401);
    });

    it('returns owner listings with incoming requests and signed photo_url', async () => {
      const findOwnerSpy = vi
        .spyOn(listingRepository, 'findListingsByOwner')
        .mockResolvedValueOnce([
          {
            ...sampleListingWithGarment,
            garment: {
              ...sampleListingWithGarment.garment,
              photo_path: 'garments/my-photo.jpg',
            },
            requests: [
              {
                ...sampleRequest,
                requester: { id: 'req_1', display_name: 'Budi Santoso', city: 'Jakarta' },
              },
            ],
          },
        ]);
      const signedSpy = vi
        .spyOn(garmentRepository, 'createSignedPhotoUrl')
        .mockResolvedValueOnce('https://signed.example.com/my-photo.jpg');

      const res = await app.request('/v1/listings/my', {
        headers: ownerHeaders,
      });

      expect(res.status).toBe(200);
      expect(findOwnerSpy).toHaveBeenCalledWith(mockOwnerId);
      expect(signedSpy).toHaveBeenCalledWith('garments/my-photo.jpg', 3600);
      const json = await res.json();
      expect(json.data).toHaveLength(1);
      expect(json.data[0].garment.photo_url).toBe('https://signed.example.com/my-photo.jpg');
      expect(json.data[0].requests).toHaveLength(1);
      expect(json.data[0].requests[0].requester.display_name).toBe('Budi Santoso');
    });
  });

  describe('Exchange Requests (FR-042 & FR-043)', () => {
    it('prevents garment owner from requesting their own listing', async () => {
      vi.spyOn(listingRepository, 'findListingById').mockResolvedValueOnce(
        sampleListingWithGarment,
      );

      const res = await app.request(`/v1/listings/${sampleListing.id}/requests`, {
        method: 'POST',
        headers: ownerHeaders, // caller is the owner
        body: JSON.stringify({ message: 'Tukar yuk' }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('pakaian milik Anda sendiri');
    });

    it('allows another user to create exchange request', async () => {
      vi.spyOn(listingRepository, 'findListingById').mockResolvedValueOnce(
        sampleListingWithGarment,
      );
      vi.spyOn(listingRepository, 'createExchangeRequest').mockResolvedValueOnce(sampleRequest);

      const res = await app.request(`/v1/listings/${sampleListing.id}/requests`, {
        method: 'POST',
        headers: requesterHeaders, // caller is requester
        body: JSON.stringify({ message: 'Bisa tukar dengan sweater saya?' }),
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.id).toBe('request_xyz_1');
    });

    it('allows owner to accept request and auto-declines other requests', async () => {
      vi.spyOn(listingRepository, 'findExchangeRequestById').mockResolvedValueOnce(sampleRequest);
      const acceptSpy = vi
        .spyOn(listingRepository, 'acceptExchangeRequest')
        .mockResolvedValueOnce();

      const res = await app.request(`/v1/exchange-requests/${sampleRequest.id}/respond`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ action: 'accept' }),
      });

      expect(res.status).toBe(200);
      expect(acceptSpy).toHaveBeenCalledWith(sampleRequest.id, mockOwnerId);
    });

    it('allows accepted requester to confirm receipt via fn_complete_transfer (FR-043)', async () => {
      const acceptedRequest = { ...sampleRequest, status: 'accepted' as const };
      vi.spyOn(listingRepository, 'findExchangeRequestById').mockResolvedValueOnce(acceptedRequest);
      vi.spyOn(listingRepository, 'completeTransfer').mockResolvedValueOnce({
        ...sampleWearableGarment,
        owner_id: mockRequesterId,
        status: 'active',
      });

      const res = await app.request(`/v1/exchange-requests/${sampleRequest.id}/confirm-receipt`, {
        method: 'POST',
        headers: requesterHeaders, // caller is the accepted requester
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.message).toContain('berhasil');
      expect(json.data.owner_id).toBe(mockRequesterId);
    });

    it('rejects confirmation if caller is not the accepted requester', async () => {
      const acceptedRequest = { ...sampleRequest, status: 'accepted' as const };
      vi.spyOn(listingRepository, 'findExchangeRequestById').mockResolvedValueOnce(acceptedRequest);

      const res = await app.request(`/v1/exchange-requests/${sampleRequest.id}/confirm-receipt`, {
        method: 'POST',
        headers: ownerHeaders, // owner attempts to confirm instead of requester
      });

      expect(res.status).toBe(403);
    });

    it('rejects expiration if caller is not an admin', async () => {
      const res = await app.request('/v1/listings/expire-reservations?days=7', {
        method: 'POST',
        headers: ownerHeaders, // consumer, not admin
      });

      expect(res.status).toBe(403);
    });

    it('expires reservations older than 7 days and returns garments to active (T-107 · FR-043)', async () => {
      vi.spyOn(listingRepository, 'expireOldReservations').mockResolvedValueOnce({
        expiredCount: 3,
        skippedCount: 0,
      });

      const adminHeaders = {
        Authorization: bearer('admin', 'admin_1'),
        'Content-Type': 'application/json',
      };

      const res = await app.request('/v1/listings/expire-reservations?days=7', {
        method: 'POST',
        headers: adminHeaders,
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.expired_count).toBe(3);
      expect(json.data.cutoff_days).toBe(7);
      expect(json.message).toContain('3 reservasi');
    });
  });
});
