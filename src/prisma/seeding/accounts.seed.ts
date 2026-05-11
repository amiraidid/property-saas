import { AccountType, PrismaClient } from "@prisma/client";

export async function seedAccounts(prisma: PrismaClient) {
    const accounts = [
        {
            name: "Telesom Zaad Account",
            code: "1100",
            type: "ASSET",
        },
        {
            name: "Dahabshiil Bank Account",
            code: "1200",
            type: "ASSET",
        },
        {
            name: "Somtel Edahab Account",
            code: "1300",
            type: "ASSET",
        },
        {
            name: "Cash on hand",
            code: "1400",
            type: "ASSET",
        },
        {
            name: "Property Management Income",
            code: "2100",
            type: "INCOME",
        },
        {
            name: "Rental Income Account",
            code: "2200",
            type: "INCOME",
        },
        {
            name: "Repairs and Maintenance",
            code: "5100",
            type: "EXPENSE",
        },
        {
            name: "Accounts Payable",
            code: "3100",
            type: "LIABILITY",
        },
        {
            name: "Payable to Property Owners",
            code: "3200",
            type: "LIABILITY",
        },
        {
            name: "Accrued Expenses",
            code: "3300",
            type: "LIABILITY",
        },
        {
            name: "Tenant Security Deposits",
            code: "3400",
            type: "LIABILITY",
        },
    ]

    const companies = await prisma.company.findMany({})
    for (const company of companies) {
        for (const account of accounts) {
            await prisma.account.upsert({
                where: { code_companyId: { code: account.code, companyId: company.id } },
                create: {
                    ...account,
                    type: account.type as AccountType,
                    companyId: company.id,
                },
                update: {}
            })
        }
    }

    console.log('Seeding Sample Accounts');
}
const prisma = new PrismaClient();

if (require.main === module) {
    seedAccounts(prisma)
        .catch(console.error)
        .finally(() => prisma.$disconnect());
}