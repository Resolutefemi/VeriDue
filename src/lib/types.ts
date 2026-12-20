export type ReceiptCategory = "faculty_due" | "departmental_due" | "handout";

export type ReceiptStatus = "VERIFIED" | "CLEARED" | "COLLECTED" | "VOIDED";

export type PaymentMethod = "online_paystack" | "bank_transfer" | "cash";

export interface DepartmentWorkspace {
  id: string;
  slug: string;
  shortName: string;
  name: string;
  chapter: string;
  institution: string;
  address: string;
  primaryColor: string;
  accentColor: string;
  financialSecretaryName: string;
  defaultSession: string;
}

export interface HandoutCampaign {
  id: string;
  departmentId: string;
  courseCode: string;
  title: string;
  amount: number;
  session: string;
  level: string;
  classRepName: string;
  classRepEmail: string;
  createdAt: string;
}

export interface ReceiptAuditEntry {
  id: string;
  action: "ISSUED" | "CLEARED" | "COLLECTED" | "VOIDED";
  actor: string;
  note?: string;
  at: string;
}

export interface ReceiptRecord {
  code: string;
  departmentId: string;
  category: ReceiptCategory;
  badgeLabel: string;
  session: string;
  dateIssued: string; // YYYY-MM-DD
  studentName: string;
  studentId: string; // Matric number OR JAMB reg number (100L)
  studentIdType: "Matric" | "JAMB";
  deptCode: string;
  level: string;
  email?: string;
  phone?: string;
  amount: number;
  amountInWords: string;
  purpose: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  issuedBy: string;
  signatoryLeft: string;
  signatoryLeftLabel: string;
  signatoryRightLabel: string;
  status: ReceiptStatus;
  handoutCampaignId?: string;
  clearedAt?: string;
  clearedBy?: string;
  collectedAt?: string;
  collectedBy?: string;
  voidReason?: string;
  auditLog: ReceiptAuditEntry[];
}
