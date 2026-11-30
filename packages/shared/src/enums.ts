import { z } from 'zod';

export const USER_ROLES = ['consumer', 'collector', 'admin'] as const;
export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

export const FIBER_TYPES = [
  'cotton',
  'linen',
  'viscose',
  'polyester',
  'nylon',
  'acrylic',
  'wool',
  'elastane',
  'other',
] as const;
export const fiberTypeSchema = z.enum(FIBER_TYPES);
export type FiberType = z.infer<typeof fiberTypeSchema>;

export const FIBER_CLASSES = [
  'cellulose_pure',
  'synthetic_pure',
  'other_pure',
  'blend',
  'unknown',
] as const;
export const fiberClassSchema = z.enum(FIBER_CLASSES);
export type FiberClass = z.infer<typeof fiberClassSchema>;

export const COMPOSITION_SOURCES = ['label', 'estimated', 'unknown'] as const;
export const compositionSourceSchema = z.enum(COMPOSITION_SOURCES);
export type CompositionSource = z.infer<typeof compositionSourceSchema>;

export const GARMENT_CONDITIONS = ['wearable', 'repairable', 'not_wearable'] as const;
export const garmentConditionSchema = z.enum(GARMENT_CONDITIONS);
export type GarmentCondition = z.infer<typeof garmentConditionSchema>;

export const GARMENT_CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'other'] as const;
export const garmentCategorySchema = z.enum(GARMENT_CATEGORIES);
export type GarmentCategory = z.infer<typeof garmentCategorySchema>;

export const GARMENT_STATUSES = [
  'active',
  'listed',
  'reserved',
  'at_drop_point',
  'handed_over',
] as const;
export const garmentStatusSchema = z.enum(GARMENT_STATUSES);
export type GarmentStatus = z.infer<typeof garmentStatusSchema>;

export const ROUTE_TYPES = [
  'reuse',
  'repair',
  'recycle_cellulose',
  'recycle_synthetic',
  'downcycle_blend',
  'manual_sort',
] as const;
export const routeTypeSchema = z.enum(ROUTE_TYPES);
export type RouteType = z.infer<typeof routeTypeSchema>;

export const LISTING_TYPES = ['swap', 'donate'] as const;
export const listingTypeSchema = z.enum(LISTING_TYPES);
export type ListingType = z.infer<typeof listingTypeSchema>;

export const LISTING_STATUSES = ['open', 'reserved', 'completed', 'cancelled'] as const;
export const listingStatusSchema = z.enum(LISTING_STATUSES);
export type ListingStatus = z.infer<typeof listingStatusSchema>;

export const REQUEST_STATUSES = [
  'pending',
  'accepted',
  'declined',
  'cancelled',
  'completed',
] as const;
export const requestStatusSchema = z.enum(REQUEST_STATUSES);
export type RequestStatus = z.infer<typeof requestStatusSchema>;

export const DROP_POINT_TYPES = [
  'drop_box',
  'bank_sampah',
  'community',
  'repair_workshop',
  'thrift_partner',
  'recycler',
] as const;
export const dropPointTypeSchema = z.enum(DROP_POINT_TYPES);
export type DropPointType = z.infer<typeof dropPointTypeSchema>;

export const BATCH_STATUSES = ['open', 'sealed', 'handed_over'] as const;
export const batchStatusSchema = z.enum(BATCH_STATUSES);
export type BatchStatus = z.infer<typeof batchStatusSchema>;

export const CUSTODY_EVENT_TYPES = [
  'created',
  'composition_updated',
  'composition_verified',
  'listed',
  'listing_cancelled',
  'transferred',
  'handover_initiated',
  'dropped_off',
  'batched',
  'batch_handed_over',
] as const;
export const custodyEventTypeSchema = z.enum(CUSTODY_EVENT_TYPES);
export type CustodyEventType = z.infer<typeof custodyEventTypeSchema>;
