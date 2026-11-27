// Demo data for local testing: one customer, one courier agency with service
// areas and delivery slots, and one parcel that still needs a delivery slot.
//
//   npm run seed:demo
//
// Safe to run again: existing demo rows are reused, missing slots are added and
// the demo customer's password is reset to the value below. Every record is
// clearly labelled as demo data. Refuses to run when NODE_ENV=production.

import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import prisma from "../src/config/database.js";

export const DEMO_CUSTOMER = {
    name: "Demo Customer",
    email: "customer@swiftslot.test",
    password: "Customer@123",
};

const DEMO_AGENCY = { name: "SwiftSlot Demo Courier", slug: "swiftslot-demo" };

const SERVICE_AREAS = [
    { name: "Connaught Place", city: "New Delhi", state: "Delhi", postalCode: "110001" },
    { name: "Hauz Khas", city: "New Delhi", state: "Delhi", postalCode: "110016" },
    { name: "Fort", city: "Mumbai", state: "Maharashtra", postalCode: "400001" },
    { name: "MG Road", city: "Bengaluru", state: "Karnataka", postalCode: "560001" },
];

// Daily delivery windows (24-hour, UTC-stored times as the API expects).
const WINDOWS = [
    { start: "09:00", end: "12:00", capacity: 5 },
    { start: "12:00", end: "15:00", capacity: 5 },
    { start: "15:00", end: "18:00", capacity: 4 },
    { start: "18:00", end: "21:00", capacity: 2 },
];
const DAYS = 7;

const dateOnly = (offsetDays) => {
    const today = new Date().toISOString().slice(0, 10);
    const date = new Date(`${today}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + offsetDays);
    return date;
};
const timeOnly = (hhmm) => new Date(`1970-01-01T${hhmm}:00.000Z`);

async function seedDemo() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Demo seed refuses to run with NODE_ENV=production.");
    }

    const agency = await prisma.courierAgency.upsert({
        where: { slug: DEMO_AGENCY.slug },
        update: {},
        create: DEMO_AGENCY,
    });

    for (const area of SERVICE_AREAS) {
        await prisma.serviceArea.upsert({
            where: { agencyId_postalCode: { agencyId: agency.id, postalCode: area.postalCode } },
            update: {},
            create: { ...area, agencyId: agency.id },
        });
    }

    let slotsCreated = 0;
    for (let day = 0; day < DAYS; day += 1) {
        for (const w of WINDOWS) {
            const key = { agencyId: agency.id, date: dateOnly(day), startTime: timeOnly(w.start), endTime: timeOnly(w.end) };
            const existing = await prisma.deliverySlot.findUnique({ where: { agencyId_date_startTime_endTime: key } });
            if (!existing) {
                await prisma.deliverySlot.create({ data: { ...key, capacity: w.capacity } });
                slotsCreated += 1;
            }
        }
    }

    const passwordHash = await bcrypt.hash(DEMO_CUSTOMER.password, 12);
    const customer = await prisma.user.upsert({
        where: { email: DEMO_CUSTOMER.email },
        update: { passwordHash, name: DEMO_CUSTOMER.name },
        create: { email: DEMO_CUSTOMER.email, name: DEMO_CUSTOMER.name, passwordHash, platformRole: "CUSTOMER" },
    });

    // One parcel without a delivery slot, so booking can be tried end to end.
    let consignment = await prisma.consignment.findFirst({
        where: { customerId: customer.id, agencyId: agency.id },
        orderBy: { createdAt: "asc" },
    });
    if (!consignment) {
        consignment = await prisma.$transaction(async (tx) => {
            const created = await tx.consignment.create({
                data: {
                    trackingNumber: `CDM-${randomBytes(12).toString("hex").toUpperCase()}`,
                    customerId: customer.id,
                    agencyId: agency.id,
                    senderName: DEMO_CUSTOMER.name,
                    senderPhone: "9876543210",
                    senderAddress: "12 Barakhamba Road, Connaught Place, New Delhi",
                    senderPostalCode: "110001",
                    receiverName: "Ravi Kumar",
                    receiverPhone: "9123456780",
                    receiverAddress: "B-14, Hauz Khas Village, New Delhi",
                    receiverPostalCode: "110016",
                    packageDescription: "Books (demo parcel)",
                    packageWeight: "1.250",
                },
            });
            await tx.consignmentStatusHistory.create({
                data: { consignmentId: created.id, fromStatus: null, toStatus: "CREATED", changedById: customer.id },
            });
            return created;
        });
    }

    console.log("Demo seed completed.");
    console.log(`  Customer login : ${DEMO_CUSTOMER.email} / ${DEMO_CUSTOMER.password}`);
    console.log(`  Agency         : ${agency.name} (serves ${SERVICE_AREAS.map((a) => a.postalCode).join(", ")})`);
    console.log(`  Slots          : ${slotsCreated} new, ${WINDOWS.length} windows/day for ${DAYS} days from today`);
    console.log(`  Parcel         : ${consignment.trackingNumber} (110001 → 110016, status ${consignment.status})`);
}

try {
    await seedDemo();
} catch (error) {
    console.error("Demo seed failed:", error.message);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
