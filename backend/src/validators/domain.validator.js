import { z } from 'zod';
import { paginationSchema } from './pagination.js';

const uuid = z.string().uuid('Invalid identifier');
const isoDate = z.string().datetime({ offset: true }).or(z.string().min(10));

export const studentCreateSchema = z.object({
  studentNumber: z.string().trim().min(3).max(40),
  program: z.string().trim().max(120).default(''),
  faculty: z.string().trim().max(120).default(''),
  yearOfStudy: z.number().int().min(1).max(6).default(1),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  dateOfBirth: isoDate.optional(),
  nationality: z.string().trim().max(80).optional(),
  emergencyContactName: z.string().trim().max(120).optional(),
  emergencyContactPhone: z.string().trim().max(40).optional(),
});

export const studentUpdateSchema = studentCreateSchema.partial().extend({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional(),
});

export const verifyStudentSchema = z.object({ isVerified: z.boolean() });

export const hostelCreateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  campus: z.enum(['Kigali', 'Gisenyi']).default('Kigali'),
  genderPolicy: z.enum(['male', 'female', 'mixed']),
  description: z.string().trim().max(2000).default(''),
  location: z.string().trim().max(200).default(''),
  campusZone: z.string().trim().max(100).optional(),
  contactPhone: z.string().trim().max(40).optional(),
  contactEmail: z.string().trim().email().optional(),
  administratorProfileId: uuid.optional(),
});

export const hostelUpdateSchema = hostelCreateSchema.partial().extend({ isActive: z.boolean().optional() });
export const facilitySchema = z.object({ facility: z.string().trim().min(2).max(100) });
export const hostelImageSchema = z.object({
  storagePath: z.string().trim().min(1).max(500),
  altText: z.string().trim().max(200).optional(),
  isPrimary: z.boolean().optional(),
});

export const roomCreateSchema = z.object({
  hostelId: uuid,
  roomNumber: z.string().trim().min(1).max(30),
  floor: z.number().int().optional(),
  roomType: z.enum(['single', 'double', 'triple', 'quad']),
  capacity: z.number().int().min(1).max(10),
  monthlyRent: z.number().min(0),
  semesterRent: z.number().min(0),
});

export const roomUpdateSchema = roomCreateSchema.omit({ hostelId: true }).partial();
export const bedCreateSchema = z.object({
  roomId: uuid,
  bedLabel: z.string().trim().min(1).max(40),
  status: z.enum(['available', 'maintenance', 'out_of_service']).optional(),
});
export const bedUpdateSchema = z.object({
  bedLabel: z.string().trim().min(1).max(40).optional(),
  status: z.enum(['available', 'maintenance', 'out_of_service']).optional(),
});

export const academicPeriodSchema = z.object({
  academicYear: z.string().trim().min(4).max(20),
  semester: z.number().int().min(1).max(3),
  name: z.string().trim().min(3).max(120),
  applicationStart: isoDate,
  applicationEnd: isoDate,
  semesterStart: z.string().min(8),
  semesterEnd: z.string().min(8),
  isActive: z.boolean().optional(),
});

export const preferencesSchema = z.object({
  preferredHostelIds: z.array(uuid).default([]),
  preferredRoomType: z.enum(['single', 'double', 'triple', 'quad']).optional(),
  maxMonthlyRent: z.number().min(0).optional(),
  needsAccessibility: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const bookingCreateSchema = z.object({ preferences: preferencesSchema.optional() });
export const bookingReviewSchema = z.object({
  decision: z.enum(['approved', 'rejected', 'waitlisted', 'cancelled']),
  rejectionReason: z.string().trim().max(1000).optional(),
  reviewNotes: z.string().trim().max(1000).optional(),
  bedId: uuid.optional(),
});
export const cancelBookingSchema = z.object({ reason: z.string().trim().max(1000).optional() });

export const allocationSchema = z.object({
  bookingId: uuid,
  bedId: uuid,
  notes: z.string().trim().max(1000).optional(),
});
export const releaseAllocationSchema = z.object({ reason: z.string().trim().max(1000).optional() });

export const waitingListJoinSchema = z.object({ preferredHostelIds: z.array(uuid).optional() });
export const waitingOfferSchema = z.object({ bedId: uuid, expiresAt: isoDate.optional() });
export const waitingRespondSchema = z.object({ accept: z.boolean() });

export const maintenanceCreateSchema = z.object({
  bedId: uuid.optional(),
  allocationId: uuid.optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(3000).default(''),
  category: z.enum(['plumbing', 'electrical', 'furniture', 'cleaning', 'other']).default('other'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  imagePath: z.string().trim().max(500).optional(),
});
export const maintenanceUpdateSchema = z.object({
  status: z.enum(['reported', 'in_review', 'in_progress', 'resolved', 'closed']),
  note: z.string().trim().max(2000).optional(),
});

export const occupancyCheckInSchema = z.object({ allocationId: uuid, notes: z.string().trim().max(1000).optional() });
export const occupancyCheckOutSchema = z.object({
  allocationId: uuid,
  status: z.enum(['checked_out', 'early_departure', 'no_show']).default('checked_out'),
  notes: z.string().trim().max(1000).optional(),
});

export const inquiryCreateSchema = z.object({
  hostelId: uuid.optional(),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(1).max(3000),
});
export const inquiryMessageSchema = z.object({ body: z.string().trim().min(1).max(3000) });
export const inquiryStatusSchema = z.object({ status: z.enum(['open', 'in_progress', 'resolved', 'closed']) });

export const listQuerySchema = paginationSchema.extend({
  periodId: uuid.optional(),
  ranked: z.coerce.boolean().optional(),
}).passthrough();

export function parseFilters(query, allowed) {
  const filters = {};
  for (const key of allowed) {
    if (query[key] !== undefined && query[key] !== '') filters[key] = query[key];
  }
  return filters;
}
