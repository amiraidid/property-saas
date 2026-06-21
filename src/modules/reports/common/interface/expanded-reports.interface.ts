export interface ReportPeriod {
  from: Date | null;
  to: Date | null;
}

export interface RentCollectionSummaryReport {
  companyId: string;
  companyName: string;
  period: ReportPeriod;
  expectedRent: number;
  collectedRent: number;
  outstandingRent: number;
  collectionRate: number;
  paymentsByStatus: Array<{
    status: string;
    count: number;
    amount: number;
  }>;
}

export interface OutstandingAgingRow {
  invoiceId: string;
  invoiceNumber: string;
  tenantId: string | null;
  tenantName: string;
  dueDate: Date;
  status: string;
  outstandingAmount: number;
  daysPastDue: number;
  bucket: "CURRENT" | "1_30" | "31_60" | "61_90" | "90_PLUS";
}

export interface OutstandingBalancesAgingReport {
  companyId: string;
  generatedAt: Date;
  totalOutstanding: number;
  buckets: {
    current: { count: number; amount: number };
    oneToThirty: { count: number; amount: number };
    thirtyOneToSixty: { count: number; amount: number };
    sixtyOneToNinety: { count: number; amount: number };
    ninetyPlus: { count: number; amount: number };
  };
  rows: OutstandingAgingRow[];
}

export interface OccupancyRateReport {
  companyId: string;
  asOf: Date;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
  properties: Array<{
    propertyId: string;
    propertyName: string;
    totalUnits: number;
    occupiedUnits: number;
    occupancyRate: number;
  }>;
}

export interface LeaseExpiryForecastReport {
  companyId: string;
  from: Date;
  to: Date;
  monthsAhead: number;
  totalExpiringLeases: number;
  byMonth: Array<{
    month: string;
    count: number;
  }>;
  leases: Array<{
    leaseId: string;
    endDate: Date;
    daysRemaining: number;
    tenantName: string;
    unitNumber: string;
    propertyName: string;
  }>;
}

export interface TenantStatementRow {
  date: Date;
  type: "INVOICE" | "PAYMENT";
  reference: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface TenantStatement {
  tenantId: string;
  tenantName: string;
  openingBalance: number;
  totalInvoiced: number;
  totalPaid: number;
  closingBalance: number;
  ledger: TenantStatementRow[];
}

export interface TenantStatementReport {
  companyId: string;
  period: ReportPeriod;
  tenants: TenantStatement[];
}

export interface LandlordPayoutStatementRow {
  landlordId: string;
  landlordName: string;
  paymentsCount: number;
  grossCollected: number;
  managementFee: number;
  netPayout: number;
}

export interface LandlordPayoutStatementReport {
  companyId: string;
  period: ReportPeriod;
  totals: {
    grossCollected: number;
    managementFee: number;
    netPayout: number;
  };
  landlords: LandlordPayoutStatementRow[];
}

export interface PaymentAllocationItem {
  type: string;
  allocatedAmount: number;
}

export interface PaymentAllocationRow {
  paymentId: string;
  receiptNumber: string;
  paidDate: Date;
  tenantName: string;
  invoiceNumber: string;
  paymentAmount: number;
  allocations: PaymentAllocationItem[];
}

export interface PaymentAllocationReport {
  companyId: string;
  period: ReportPeriod;
  totalsByType: Array<{
    type: string;
    amount: number;
  }>;
  payments: PaymentAllocationRow[];
}

export interface TransactionAuditTrailReport {
  companyId: string;
  period: ReportPeriod;
  total: number;
  page: number;
  limit: number;
  data: Array<{
    transactionId: string;
    date: Date;
    reference: string;
    description: string | null;
    linkedPayment: {
      paymentId: string;
      receiptNumber: string;
      amount: number;
      status: string;
      paidDate: Date;
    } | null;
    entries: Array<{
      entryId: string;
      accountId: string;
      accountCode: string;
      accountName: string;
      accountType: string;
      debit: number;
      credit: number;
    }>;
  }>;
}
