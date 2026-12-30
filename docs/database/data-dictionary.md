# Data Dictionary

All tables use UUID primary keys and `created_at timestamptz NOT NULL DEFAULT now()`.
Tables marked with `updated_at` maintain it via the `trg_<table>_updated_at` trigger.

| Table | Important columns | Purpose / constraints |
| --- | --- | --- |
| `profiles` | `id` (FK auth.users), `email` UK, `full_name`, `role` in (student, admin, staff), `is_verified` | Identity and role; created by `handle_new_auth_user` with `student` role only |
| `students` | `id`, `profile_id` UK, `student_number` UK, `program`, `faculty`, `year_of_study` 1–6, `enrollment_status`, `verified_at`, `verified_by` | Academic and verification details |
| `academic_periods` | `academic_year`, `semester`, `application_start`, `application_end`, `semester_start`, `semester_end`, `is_active` | Semester application windows; unique (academic_year, semester); only one active period |
| `hostels` | `name` UK, `gender_policy`, `description`, `location`, `campus_zone`, `contact_phone`, `contact_email`, `administrator_profile_id`, `is_active` | On-campus residence listings |
| `hostel_images` | `hostel_id`, `storage_path`, `alt_text`, `is_primary`, `sort_order` | Supabase Storage images |
| `hostel_facilities` | `hostel_id`, `facility` | Unique (hostel_id, facility) |
| `rooms` | `hostel_id`, `room_number`, `floor`, `room_type`, `capacity` > 0, `monthly_rent`, `semester_rent` | Unique (hostel_id, room_number); rent information |
| `beds` | `room_id`, `bed_label`, `status` in (available, maintenance, out_of_service) | Unique (room_id, bed_label); individual allocatable units |
| `bookings` | `reference` UK, `student_id`, `academic_period_id`, `status`, `preferences` jsonb, `rejection_reason`, `reviewed_by`, `reviewed_at` | Semester applications; partial unique active booking index |
| `allocations` | `booking_id` UK, `bed_id`, `student_id`, `academic_period_id`, `status` in (active, released, expired), `allocated_by`, `allocated_at`, `released_at` | Bed assignment; partial unique active bed index; requires approved booking |
| `booking_status_history` | `booking_id`, `from_status`, `to_status`, `changed_by`, `reason` | Append-only decision audit |
| `accommodation_preferences` | `student_id`, `academic_period_id`, `preferred_hostel_ids` uuid[], `preferred_room_type`, `max_monthly_rent`, `needs_accessibility`, `notes` | Ranking inputs; unique (student_id, academic_period_id) |
| `allocation_rules` | `name` UK, `rule_key` UK, `description`, `weight` 0–100, `is_active`, `config` jsonb | Administrator-controlled configurable priorities |
| `waiting_list` | `student_id`, `academic_period_id`, `preferred_hostel_ids`, `priority_score`, `status`, `offered_bed_id`, `offer_expires_at` | Vacancy queue; unique (student_id, academic_period_id) |
| `notifications` | `user_id`, `title`, `body`, `type`, `link`, `metadata`, `is_read`, `read_at` | In-app updates |
| `inquiries` | `student_id`, `hostel_id`, `subject`, `status` | Student-to-administrator threads |
| `inquiry_messages` | `inquiry_id`, `sender_id`, `body`, `is_staff_response` | Thread messages |
| `maintenance_requests` | `student_id`, `bed_id`, `allocation_id`, `title`, `description`, `category`, `priority`, `status`, `image_path`, `resolved_at` | Issue reporting |
| `maintenance_updates` | `request_id`, `updated_by`, `status`, `note` | Progress and resolution history |
| `occupancy_records` | `allocation_id` UK, `student_id`, `bed_id`, `status` in (checked_in, checked_out, no_show, early_departure), `check_in_at`, `check_out_at`, `recorded_by` | Actual physical occupancy, distinct from approval/allocation |
| `activity_logs` | `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `ip_address` | Administrative audit trail |
