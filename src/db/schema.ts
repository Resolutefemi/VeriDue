import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  passwordHash: text("password_hash"),
  defaultRole: text("default_role").default("student").notNull(),
  studentId: text("student_id"),
  studentIdType: text("student_id_type"),
  googleSub: text("google_sub").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_reset_tokens_user").on(t.userId)]
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_auth_sessions_user").on(t.userId)]
);

export const schools = pgTable("schools", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  address: text("address").notNull(),
  logoKey: text("logo_key"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const faculties = pgTable(
  "faculties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    logoKey: text("logo_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_faculties_school").on(t.schoolId)]
);

export const departments = pgTable(
  "departments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    facultyId: uuid("faculty_id")
      .notNull()
      .references(() => faculties.id, { onDelete: "cascade" }),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    receiptHeader: text("receipt_header").notNull(),
    chapterLabel: text("chapter_label").default("").notNull(),
    addressLine: text("address_line").notNull(),
    primaryColor: text("primary_color").default("#1d5fa7").notNull(),
    accentColor: text("accent_color").default("#0f2b5b").notNull(),
    financialSecretaryName: text("financial_secretary_name").notNull(),
    defaultSession: text("default_session").default("26/27").notNull(),
    logoKey: text("logo_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_departments_school").on(t.schoolId),
    index("idx_departments_faculty").on(t.facultyId),
  ]
);

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // 'admin' | 'exco' | 'verifier' | 'class_rep'
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("uniq_membership_dept_user").on(t.departmentId, t.userId)]
);

export const classRosters = pgTable(
  "class_rosters",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    session: text("session").notNull(),
    level: text("level").notNull(),
    studentName: text("student_name").notNull(),
    studentId: text("student_id").notNull(),
    studentIdType: text("student_id_type").default("Matric").notNull(), // 'Matric' | 'JAMB'
    email: text("email"),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_roster_dept_level").on(t.departmentId, t.level),
    uniqueIndex("uniq_roster_student").on(t.departmentId, t.session, t.studentId),
  ]
);

// Unified campaign table for: faculty_due | departmental_due | handout
export const paymentCampaigns = pgTable(
  "payment_campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    category: text("category").notNull(), // 'faculty_due' | 'departmental_due' | 'handout'
    badgeLabel: text("badge_label").notNull(), // 'FACULTY DUE RECEIPT' | 'DEPARTMENTAL DUE RECEIPT' | 'HANDOUT RECEIPT'
    codePrefix: text("code_prefix").notNull(),
    courseCode: text("course_code"),
    title: text("title").notNull(),
    description: text("description"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    session: text("session").notNull(),
    level: text("level").notNull(), // e.g. 'All Levels' | '100 Level' | '200 Level'
    bankName: text("bank_name").notNull(),
    bankCode: text("bank_code"),
    accountNumber: text("account_number").notNull(),
    accountName: text("account_name").notNull(),
    paystackSubaccountCode: text("paystack_subaccount_code"),
    signatoryName: text("signatory_name").notNull(),
    signatoryLabel: text("signatory_label").notNull(), // 'Financial Secretary' | 'Class Representative'
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_campaigns_dept").on(t.departmentId)]
);

export interface GeminiScanResult {
  amountDetected: number | null;
  currency: string | null;
  senderName: string | null;
  recipientName: string | null;
  recipientAccount: string | null;
  bankName: string | null;
  transferReference: string | null;
  transferDate: string | null;
  amountMatches: boolean;
  recipientMatches: boolean;
  possibleEditSignals: string[];
  aiVerdict: "LIKELY_VALID" | "NEEDS_REVIEW" | "MISMATCH";
  confidence: number;
  summary: string;
}

export const paymentSubmissions = pgTable(
  "payment_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => paymentCampaigns.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    studentName: text("student_name").notNull(),
    studentId: text("student_id").notNull(),
    studentIdType: text("student_id_type").default("Matric").notNull(),
    deptCode: text("dept_code").notNull(),
    level: text("level").notNull(),
    email: text("email"),
    phone: text("phone"),
    paymentMethod: text("payment_method").default("bank_transfer").notNull(), // 'bank_transfer' | 'cash'
    proofObjectKey: text("proof_object_key"),
    proofMimeType: text("proof_mime_type"),
    transferReference: text("transfer_reference"),
    duplicateFlag: boolean("duplicate_flag").default(false).notNull(),
    aiScan: jsonb("ai_scan").$type<GeminiScanResult | null>(),
    aiVerdict: text("ai_verdict").default("PENDING").notNull(), // 'LIKELY_VALID' | 'NEEDS_REVIEW' | 'MISMATCH' | 'MANUAL_CASH' | 'PENDING'
    status: text("status").default("PENDING").notNull(), // 'PENDING' | 'APPROVED' | 'REJECTED'
    reviewNote: text("review_note"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_submissions_dept_status").on(t.departmentId, t.status),
    index("idx_submissions_campaign").on(t.campaignId),
    index("idx_submissions_ref").on(t.transferReference),
  ]
);

export const receipts = pgTable(
  "receipts",
  {
    code: text("code").primaryKey(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => paymentCampaigns.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id").references(() => paymentSubmissions.id, {
      onDelete: "set null",
    }),
    category: text("category").notNull(),
    badgeLabel: text("badge_label").notNull(),
    session: text("session").notNull(),
    dateIssued: text("date_issued").notNull(), // YYYY-MM-DD
    studentName: text("student_name").notNull(),
    studentId: text("student_id").notNull(),
    studentIdType: text("student_id_type").notNull(),
    deptCode: text("dept_code").notNull(),
    level: text("level").notNull(),
    email: text("email"),
    phone: text("phone"),
    amount: integer("amount").notNull(), // stored in Naira
    amountInWords: text("amount_in_words").notNull(),
    purpose: text("purpose").notNull(),
    paymentMethod: text("payment_method").notNull(),
    paymentReference: text("payment_reference"),
    issuedByName: text("issued_by_name").notNull(),
    issuedByUserId: uuid("issued_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    signatoryLeft: text("signatory_left").notNull(),
    signatoryLeftLabel: text("signatory_left_label").notNull(),
    status: text("status").default("VERIFIED").notNull(), // 'VERIFIED' | 'CLEARED' | 'COLLECTED' | 'VOIDED'
    clearedAt: timestamp("cleared_at", { withTimezone: true }),
    clearedBy: text("cleared_by"),
    collectedAt: timestamp("collected_at", { withTimezone: true }),
    collectedBy: text("collected_by"),
    voidReason: text("void_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_receipts_dept").on(t.departmentId),
    index("idx_receipts_campaign").on(t.campaignId),
    index("idx_receipts_student_id").on(t.studentId),
  ]
);

export const receiptAuditLogs = pgTable(
  "receipt_audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    receiptCode: text("receipt_code")
      .notNull()
      .references(() => receipts.code, { onDelete: "cascade" }),
    action: text("action").notNull(), // 'ISSUED' | 'CLEARED' | 'COLLECTED' | 'VOIDED'
    actorName: text("actor_name").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_audit_receipt_code").on(t.receiptCode)]
);
