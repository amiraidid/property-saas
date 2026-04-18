export enum LeaseStatus {
    DRAFT="DRAFT",        // optional: being created
    PENDING= "PENDING",      // awaiting approval / not started
    ACTIVE="ACTIVE",       // currently running
    EXPIRED="EXPIRED",      // ended naturally (end date reached)
    TERMINATED="TERMINATED",   // ended early (manual cancellation)
}