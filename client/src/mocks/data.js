/*
 * Mock fixtures — placeholder data only, no API calls.
 *
 * Every object here uses the exact field names from prisma/schema.prisma, and
 * honours how Prisma actually serialises over JSON:
 *
 *   - `totalCost` is Decimal @db.Decimal(10,2)  -> STRING, e.g. "182.50"
 *   - `serviceDate` / `userBirthdate` are @db.Date -> ISO STRING, "2026-05-14"
 *   - `avgKmPerDay`, `location`, `profilePicture`, `invoicePhoto`, `notes`
 *     are nullable in the schema, so at least one fixture leaves them null.
 *
 * That means replacing these exports with `fetch()` results later is a
 * drop-in swap — no component prop shapes change.
 *
 * Values are lifted from the Pencil export so each screen renders exactly what
 * the artboards show.
 */

import invoiceSample from '../assets/mock/invoice-sample.jpg';

// ─────────────────────────────────────────────────────────
// User
// ─────────────────────────────────────────────────────────
export const currentUser = {
  id: '0192f3a1-0000-7000-8000-000000000001',
  userName: 'amir.hakim',
  firstName: 'Amir',
  lastName: 'Hakim',
  userEmail: 'amir.hakim@gmail.com',
  userContact: '+60 12-345 6789',
  userBirthdate: '1994-03-12',
  location: 'Selangor, Malaysia',
  profilePicture: null, // null -> Avatar falls back to initials, as drawn ("AH")
  createdAt: '2025-11-04T09:12:00.000Z',
  updatedAt: '2026-05-14T02:30:00.000Z',
};

// ─────────────────────────────────────────────────────────
// Motorcycles
// ─────────────────────────────────────────────────────────
export const motorcycles = [
  {
    id: '0192f3a1-0000-7000-8000-00000000m001',
    userId: currentUser.id,
    plateNumber: 'WVX 1234',
    motorcycleType: 'Yamaha Y15ZR',
    currentMileage: 18420,
    avgKmPerDay: 42,
    createdAt: '2025-11-04T09:20:00.000Z',
    updatedAt: '2026-05-24T06:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000m002',
    userId: currentUser.id,
    plateNumber: 'JHM 88',
    motorcycleType: 'Honda RS150',
    currentMileage: 32910,
    avgKmPerDay: 55,
    createdAt: '2025-11-04T09:24:00.000Z',
    updatedAt: '2026-05-20T06:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000m003',
    userId: currentUser.id,
    plateNumber: 'BMT 6021',
    motorcycleType: 'Yamaha MT-07',
    currentMileage: 8540,
    // Nullable in the schema — exercises the "no day estimate" path.
    avgKmPerDay: null,
    createdAt: '2026-01-18T04:00:00.000Z',
    updatedAt: '2026-05-02T06:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000m004',
    userId: currentUser.id,
    plateNumber: 'WA 7788',
    motorcycleType: 'Honda RS150R',
    currentMileage: 14220,
    avgKmPerDay: 30,
    createdAt: '2026-02-09T04:00:00.000Z',
    updatedAt: '2026-05-11T06:00:00.000Z',
  },
];

// ─────────────────────────────────────────────────────────
// Service intervals
//
// intervalKm + lastServiceMileage are chosen so that the derived
// "due at" figures match the exported Dashboard exactly against the
// Y15ZR's 18,420 km:
//   18,300 / 18,360 (overdue) · 19,000 / 19,240 (due soon) · 21,600 / 26,800 (ok)
// ─────────────────────────────────────────────────────────
export const serviceIntervals = [
  {
    id: '0192f3a1-0000-7000-8000-00000000i001',
    motorcycleId: motorcycles[0].id,
    itemName: 'Chain & sprocket',
    intervalKm: 8000,
    lastServiceMileage: 10300, // due at 18,300 -> 120 km overdue
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2025-11-04T09:30:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i002',
    motorcycleId: motorcycles[0].id,
    itemName: 'Front brake pads',
    intervalKm: 12000,
    lastServiceMileage: 6360, // due at 18,360 -> 60 km overdue
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2025-11-04T09:30:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i003',
    motorcycleId: motorcycles[0].id,
    itemName: 'Engine oil',
    intervalKm: 2000,
    lastServiceMileage: 17000, // due at 19,000 -> 580 km left, ~14 days
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2026-05-14T09:30:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i004',
    motorcycleId: motorcycles[0].id,
    itemName: 'Air filter',
    intervalKm: 8000,
    lastServiceMileage: 11240, // due at 19,240 -> 820 km left, ~20 days
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2025-11-04T09:30:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i005',
    motorcycleId: motorcycles[0].id,
    itemName: 'Spark plug',
    intervalKm: 12000,
    lastServiceMileage: 9600, // due at 21,600 -> 3,200 km left
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2025-11-04T09:30:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i006',
    motorcycleId: motorcycles[0].id,
    itemName: 'Tyre inspection',
    intervalKm: 10000,
    lastServiceMileage: 16800, // due at 26,800 -> 8,400 km left
    createdAt: '2025-11-04T09:30:00.000Z',
    updatedAt: '2025-11-04T09:30:00.000Z',
  },

  // A second bike, so switching the Dashboard selector shows different data.
  {
    id: '0192f3a1-0000-7000-8000-00000000i007',
    motorcycleId: motorcycles[1].id,
    itemName: 'Engine oil',
    intervalKm: 2500,
    lastServiceMileage: 31000, // due at 33,500 -> 590 km left
    createdAt: '2025-11-04T09:34:00.000Z',
    updatedAt: '2026-04-02T09:34:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i008',
    motorcycleId: motorcycles[1].id,
    itemName: 'Chain & sprocket',
    intervalKm: 9000,
    lastServiceMileage: 23500, // due at 32,500 -> 410 km overdue
    createdAt: '2025-11-04T09:34:00.000Z',
    updatedAt: '2025-11-04T09:34:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000i009',
    motorcycleId: motorcycles[3].id,
    itemName: 'Engine oil',
    intervalKm: 2000,
    lastServiceMileage: 13500, // due at 15,500 -> 1,280 km left
    createdAt: '2026-02-09T04:10:00.000Z',
    updatedAt: '2026-02-09T04:10:00.000Z',
  },
];

// ─────────────────────────────────────────────────────────
// Workshops
// ─────────────────────────────────────────────────────────
export const workshops = [
  {
    id: '0192f3a1-0000-7000-8000-00000000w001',
    userId: currentUser.id,
    workshopName: 'Ah Seng Motor',
    workshopAddress: 'Petaling Jaya, Selangor',
    workshopContact: '+60 12-345 6789',
    workshopWorkingHour: 'Mon–Sat, 9am–7pm',
    createdAt: '2025-11-04T10:00:00.000Z',
    updatedAt: '2025-11-04T10:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000w002',
    userId: currentUser.id,
    workshopName: 'Bengkel Motosikal Rahman',
    workshopAddress: 'Shah Alam, Selangor',
    workshopContact: '+60 13-889 2210',
    workshopWorkingHour: 'Daily, 8:30am–8pm',
    createdAt: '2025-11-12T10:00:00.000Z',
    updatedAt: '2025-11-12T10:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000w003',
    userId: currentUser.id,
    workshopName: 'MotoCare Puchong',
    workshopAddress: 'Puchong, Selangor',
    workshopContact: '+60 17-662 4098',
    workshopWorkingHour: 'Mon–Sat, 10am–9pm',
    createdAt: '2026-01-06T10:00:00.000Z',
    updatedAt: '2026-01-06T10:00:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000w004',
    userId: currentUser.id,
    workshopName: 'Hup Lee Motor',
    workshopAddress: 'Klang, Selangor',
    workshopContact: '+60 16-228 7745',
    workshopWorkingHour: 'Mon–Fri, 9am–6pm',
    createdAt: '2026-03-21T10:00:00.000Z',
    updatedAt: '2026-03-21T10:00:00.000Z',
  },
];

// ─────────────────────────────────────────────────────────
// Services
//
// `motorcycle` and `workshop` are included the way a Prisma
// `findMany({ include: { motorcycle: true, workshop: true } })` would return
// them, since every History screen shows the workshop name alongside the visit.
// ─────────────────────────────────────────────────────────
export const services = [
  {
    id: '0192f3a1-0000-7000-8000-00000000s001',
    motorcycleId: motorcycles[0].id,
    workshopId: workshops[0].id,
    serviceDate: '2026-05-14',
    serviceMileage: 17900,
    invoicePhoto: invoiceSample,
    totalCost: '182.50',
    notes:
      'Changed engine oil and front brake pads. Chain cleaned and lubricated. Advised to check tyres next visit.',
    motorcycle: motorcycles[0],
    workshop: workshops[0],
    createdAt: '2026-05-14T11:02:00.000Z',
    updatedAt: '2026-05-14T11:02:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000s002',
    motorcycleId: motorcycles[0].id,
    workshopId: workshops[2].id,
    serviceDate: '2026-02-08',
    serviceMileage: 15200,
    invoicePhoto: null, // nullable — exercises the "no invoice" path
    totalCost: '96.00',
    notes: 'Routine engine oil change and general inspection.',
    motorcycle: motorcycles[0],
    workshop: workshops[2],
    createdAt: '2026-02-08T09:40:00.000Z',
    updatedAt: '2026-02-08T09:40:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000s003',
    motorcycleId: motorcycles[0].id,
    workshopId: workshops[1].id,
    serviceDate: '2025-11-20',
    serviceMileage: 12800,
    invoicePhoto: null,
    totalCost: '240.50',
    notes: 'Replaced chain and both sprockets. New air filter fitted.',
    motorcycle: motorcycles[0],
    workshop: workshops[1],
    createdAt: '2025-11-20T08:15:00.000Z',
    updatedAt: '2025-11-20T08:15:00.000Z',
  },
  {
    id: '0192f3a1-0000-7000-8000-00000000s004',
    motorcycleId: motorcycles[0].id,
    workshopId: workshops[0].id,
    serviceDate: '2025-08-03',
    serviceMileage: 9600,
    invoicePhoto: null,
    totalCost: '74.00',
    notes: null, // nullable
    motorcycle: motorcycles[0],
    workshop: workshops[0],
    createdAt: '2025-08-03T07:50:00.000Z',
    updatedAt: '2025-08-03T07:50:00.000Z',
  },
];

// ─────────────────────────────────────────────────────────
// Selectors — stand in for the queries the API will eventually run.
// ─────────────────────────────────────────────────────────
export const getMotorcycleById = (id) => motorcycles.find((m) => m.id === id);

export const getWorkshopById = (id) => workshops.find((w) => w.id === id);

export const getServiceById = (id) => services.find((s) => s.id === id);

export const getIntervalsForMotorcycle = (motorcycleId) =>
  serviceIntervals.filter((i) => i.motorcycleId === motorcycleId);

export const getServicesForMotorcycle = (motorcycleId) =>
  services
    .filter((s) => s.motorcycleId === motorcycleId)
    .sort((a, b) => b.serviceDate.localeCompare(a.serviceDate));

/**
 * The History detail pane shows "ODOMETER DELTA +2,700 km" — the distance
 * covered since the previous visit on the same bike. Derived, not stored.
 */
export function getOdometerDelta(service) {
  const history = getServicesForMotorcycle(service.motorcycleId);
  const index = history.findIndex((s) => s.id === service.id);
  const previous = history[index + 1];
  if (!previous) return null;
  return service.serviceMileage - previous.serviceMileage;
}
