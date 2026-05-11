import { UnitType } from "../units/units.enum";
import { LeaseStatus } from "./leases.enum";

export interface PdfData {
    // company Info
    companyName: string,
    companyEmail: string,
    companyPhone: string,
    companyAddress: string,
    companyCity: string,
    companyCountry: string,

    // lease info
    leaseStartDate: Date;
    leaseEndDate: Date;
    leaseStatus: LeaseStatus;
    leaseCreatedAt: Date;
    leaseUpdatedAt: Date;

    // unit info
    unitUnitNumber: string;
    unitRentAmount: number;
    unitDeposit: number;
    // sizeSqFt: number | null;
    // bedrooms: number;
    // bathrooms: number;
    // floor: number | null;
    Unittype: UnitType;

    // tenant info
    tenantFirstName: string;
    tenantMiddleName: string;
    tenantLastName: string;
    tenantCity: string;
    tenantAddress: string;
    tenantNationality: string;
    tenantPhone: string;
    tenantEmail: string;
}