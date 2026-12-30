# Entity Relationship Diagram

```mermaid
erDiagram
  auth_users ||--o| profiles : "id (auth.users)"
  profiles ||--o| students : "profile_id"
  profiles ||--o{ activity_logs : "actor_id"
  profiles ||--o{ notifications : "user_id"

  academic_periods ||--o{ bookings : "academic_period_id"
  academic_periods ||--o{ allocations : "academic_period_id"
  academic_periods ||--o{ accommodation_preferences : "academic_period_id"
  academic_periods ||--o{ waiting_list : "academic_period_id"

  hostels ||--o{ hostel_images : "hostel_id"
  hostels ||--o{ hostel_facilities : "hostel_id"
  hostels ||--o{ rooms : "hostel_id"
  hostels ||--o{ inquiries : "hostel_id"
  profiles ||--o{ hostels : "administrator_profile_id"

  rooms ||--o{ beds : "room_id"
  beds ||--o{ allocations : "bed_id"
  beds ||--o{ waiting_list : "offered_bed_id"
  beds ||--o{ maintenance_requests : "bed_id"
  beds ||--o{ occupancy_records : "bed_id"

  students ||--o{ bookings : "student_id"
  students ||--o{ allocations : "student_id"
  students ||--o{ accommodation_preferences : "student_id"
  students ||--o{ waiting_list : "student_id"
  students ||--o{ inquiries : "student_id"
  students ||--o{ maintenance_requests : "student_id"
  students ||--o{ occupancy_records : "student_id"

  bookings ||--o| allocations : "booking_id"
  bookings ||--o{ booking_status_history : "booking_id"
  allocations ||--o{ maintenance_requests : "allocation_id"
  allocations ||--o| occupancy_records : "allocation_id"

  inquiries ||--o{ inquiry_messages : "inquiry_id"
  maintenance_requests ||--o{ maintenance_updates : "request_id"

  profiles {
    uuid id PK
    text email UK
    text full_name
    text role
    boolean is_verified
  }
  students {
    uuid id PK
    uuid profile_id UK
    text student_number UK
    text program
    integer year_of_study
    text enrollment_status
  }
  academic_periods {
    uuid id PK
    text academic_year
    integer semester
    timestamptz application_start
    timestamptz application_end
    boolean is_active
  }
  hostels {
    uuid id PK
    text name UK
    text gender_policy
    text location
    boolean is_active
  }
  rooms {
    uuid id PK
    uuid hostel_id FK
    text room_number
    text room_type
    integer capacity
    numeric monthly_rent
    numeric semester_rent
  }
  beds {
    uuid id PK
    uuid room_id FK
    text bed_label
    text status
  }
  bookings {
    uuid id PK
    text reference UK
    uuid student_id FK
    uuid academic_period_id FK
    text status
    jsonb preferences
  }
  allocations {
    uuid id PK
    uuid booking_id UK
    uuid bed_id FK
    uuid student_id FK
    text status
  }
  booking_status_history {
    uuid id PK
    uuid booking_id FK
    text from_status
    text to_status
  }
  accommodation_preferences {
    uuid id PK
    uuid student_id FK
    uuid academic_period_id FK
    uuid[] preferred_hostel_ids
  }
  allocation_rules {
    uuid id PK
    text rule_key UK
    integer weight
    boolean is_active
  }
  waiting_list {
    uuid id PK
    uuid student_id FK
    uuid academic_period_id FK
    integer priority_score
    text status
  }
  notifications {
    uuid id PK
    uuid user_id FK
    text title
    text type
    boolean is_read
  }
  inquiries {
    uuid id PK
    uuid student_id FK
    uuid hostel_id FK
    text subject
    text status
  }
  inquiry_messages {
    uuid id PK
    uuid inquiry_id FK
    uuid sender_id FK
    text body
  }
  maintenance_requests {
    uuid id PK
    uuid student_id FK
    uuid bed_id FK
    text category
    text status
  }
  maintenance_updates {
    uuid id PK
    uuid request_id FK
    text status
    text note
  }
  occupancy_records {
    uuid id PK
    uuid allocation_id UK
    uuid student_id FK
    uuid bed_id FK
    text status
  }
  activity_logs {
    uuid id PK
    uuid actor_id FK
    text action
    jsonb metadata
  }
```

## Critical integrity rules enforced in the database

| Rule | Mechanism |
| --- | --- |
| One active booking per student per semester | Partial unique index `bookings_single_active_per_student_period_idx` |
| Approved booking required for active allocation | Trigger `trg_enforce_allocation_booking_state` |
| Bed cannot be double-allocated | Partial unique index `allocations_single_active_bed_idx` |
| Pending/rejected/cancelled bookings occupy no bed | Trigger + index above (only `approved` bookings can be allocated) |
| Actual occupancy distinct from approval/allocation | Separate `occupancy_records` table with FK to active allocation |
| Booking decision history | Trigger `trg_record_booking_transition` inserts into `booking_status_history` |
| Unauthorized status changes blocked | Trigger `trg_enforce_booking_status_transition` |
| Administrative operations auditable | `activity_logs` table (service-role writes) |
