const { createPrismaClient } = require('../src/config/database');
const bcrypt = require('bcryptjs');

const prisma = createPrismaClient();

const hash = (password) => bcrypt.hash(password, 10);

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(10, 0, 0, 0);
  return d;
};

async function seed({ reset = true } = {}) {
  try {
    if (!reset) {
      const existing = await prisma.user.count();
      if (existing > 0) {
        console.log('Database already has data; skipping seed.');
        return;
      }
    }

    await prisma.auditLog.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.rentalAgreement.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.maintenanceNote.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.rentalLocation.deleteMany();
  await prisma.user.deleteMany();

  const [downtown, airport, north] = await Promise.all([
    prisma.rentalLocation.create({
      data: { name: 'Downtown Branch', address: '120 Market Street', city: 'Fairfield', phone: '641-555-0101' },
    }),
    prisma.rentalLocation.create({
      data: { name: 'Airport Branch', address: '1 Terminal Drive', city: 'Cedar Rapids', phone: '319-555-0144' },
    }),
    prisma.rentalLocation.create({
      data: { name: 'Northside Branch', address: '88 University Ave', city: 'Iowa City', phone: '319-555-0190' },
    }),
  ]);

  const licenceExpiry = new Date('2030-06-01');

  const [admin, staff, fleet, manager, customer, amina] = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@cars4rent.com',
        passwordHash: await hash('Admin123!'),
        firstName: 'Chinonso',
        lastName: 'Ikewelugo',
        role: 'ADMIN',
        phone: '641-555-1000',
        isVerified: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'staff@cars4rent.com',
        passwordHash: await hash('Staff123!'),
        firstName: 'Maya',
        lastName: 'Okeke',
        role: 'STAFF',
        phone: '641-555-1001',
        isVerified: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'fleet@cars4rent.com',
        passwordHash: await hash('Fleet123!'),
        firstName: 'Luis',
        lastName: 'Ramirez',
        role: 'FLEET_MANAGER',
        phone: '641-555-1002',
        isVerified: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'manager@cars4rent.com',
        passwordHash: await hash('Manager123!'),
        firstName: 'Priya',
        lastName: 'Shah',
        role: 'MANAGER',
        phone: '641-555-1003',
        isVerified: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'customer@cars4rent.com',
        passwordHash: await hash('Customer123!'),
        firstName: 'Jordan',
        lastName: 'Adeyemi',
        role: 'CUSTOMER',
        phone: '641-555-2001',
        dateOfBirth: new Date('1996-03-14'),
        driversLicenceNumber: 'IA-8829104',
        licenceExpiry,
        isVerified: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'amina@example.com',
        passwordHash: await hash('Customer123!'),
        firstName: 'Amina',
        lastName: 'Hassan',
        role: 'CUSTOMER',
        phone: '641-555-2002',
        dateOfBirth: new Date('1992-11-02'),
        driversLicenceNumber: 'IA-4412290',
        licenceExpiry,
        isVerified: true,
      },
    }),
  ]);

  const cars = [
    {
      make: 'Toyota', model: 'Corolla', year: 2023, color: 'Pearl White', registrationPlate: 'C4R-1001',
      category: 'ECONOMY', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 5,
      dailyRate: 42, imageUrl: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=80',
      locationId: downtown.id, features: ['Bluetooth', 'Backup camera', 'USB-C'], odometer: 18440,
    },
    {
      make: 'Honda', model: 'Civic', year: 2024, color: 'Sonic Gray', registrationPlate: 'C4R-1002',
      category: 'COMPACT', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 5,
      dailyRate: 48, imageUrl: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=80',
      locationId: downtown.id, features: ['Apple CarPlay', 'Lane assist'], odometer: 9200,
    },
    {
      make: 'Toyota', model: 'Camry', year: 2023, color: 'Midnight Black', registrationPlate: 'C4R-2101',
      category: 'SEDAN', transmission: 'AUTOMATIC', fuelType: 'HYBRID', seatingCapacity: 5,
      dailyRate: 62, imageUrl: 'https://images.unsplash.com/photo-1623869675781-80aa31012a5a?auto=format&fit=crop&w=1400&q=80',
      locationId: airport.id, features: ['Hybrid', 'Adaptive cruise', 'Heated seats'], odometer: 22110,
    },
    {
      make: 'Tesla', model: 'Model 3', year: 2024, color: 'Deep Blue', registrationPlate: 'C4R-3101',
      category: 'SEDAN', transmission: 'AUTOMATIC', fuelType: 'ELECTRIC', seatingCapacity: 5,
      dailyRate: 89, imageUrl: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1400&q=80',
      locationId: airport.id, features: ['Autopilot', 'Supercharging', 'Glass roof'], odometer: 7400, minAge: 21,
    },
    {
      make: 'Ford', model: 'Explorer', year: 2023, color: 'Oxford White', registrationPlate: 'C4R-4101',
      category: 'SUV', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 7,
      dailyRate: 78, imageUrl: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=80',
      locationId: north.id, features: ['3rd row', 'AWD', 'Tow package'], odometer: 30120,
    },
    {
      make: 'BMW', model: '3 Series', year: 2024, color: 'Alpine White', registrationPlate: 'C4R-5101',
      category: 'LUXURY', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 5,
      dailyRate: 115, imageUrl: 'https://images.unsplash.com/photo-1555215695-3003190f0b0b?auto=format&fit=crop&w=1400&q=80',
      locationId: downtown.id, features: ['Leather', 'Harman Kardon', 'Sport mode'], odometer: 6100, minAge: 25,
    },
    {
      make: 'Mercedes-Benz', model: 'C-Class', year: 2023, color: 'Obsidian Black', registrationPlate: 'C4R-5102',
      category: 'LUXURY', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 5,
      dailyRate: 128, imageUrl: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=80',
      locationId: airport.id, features: ['MBUX', 'Ambient lighting'], odometer: 15400, minAge: 25,
    },
    {
      make: 'Toyota', model: 'Sienna', year: 2022, color: 'Celestial Silver', registrationPlate: 'C4R-6101',
      category: 'VAN', transmission: 'AUTOMATIC', fuelType: 'HYBRID', seatingCapacity: 8,
      dailyRate: 95, imageUrl: 'https://images.unsplash.com/photo-1464219782432-3266d375c64d?auto=format&fit=crop&w=1400&q=80',
      locationId: north.id, features: ['Sliding doors', 'Hybrid', 'Family pack'], odometer: 41200,
    },
    {
      make: 'Porsche', model: '911 Carrera', year: 2022, color: 'Guards Red', registrationPlate: 'C4R-7101',
      category: 'PREMIUM', transmission: 'AUTOMATIC', fuelType: 'PETROL', seatingCapacity: 2,
      dailyRate: 249, imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80',
      locationId: downtown.id, features: ['Sport chrono', 'PDK', 'Premium audio'], odometer: 8900, minAge: 25,
    },
    {
      make: 'Nissan', model: 'Versa', year: 2024, color: 'Electric Blue', registrationPlate: 'C4R-1003',
      category: 'ECONOMY', transmission: 'MANUAL', fuelType: 'PETROL', seatingCapacity: 5,
      dailyRate: 36, imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce16bb?auto=format&fit=crop&w=1400&q=80',
      locationId: north.id, features: ['Great MPG', 'Bluetooth'], odometer: 5100,
    },
  ];

  const vehicles = [];
  for (const car of cars) {
    vehicles.push(
      await prisma.vehicle.create({
        data: {
          ...car,
          features: JSON.stringify(car.features),
          minAge: car.minAge || 21,
        },
      })
    );
  }

  const corolla = vehicles[0];
  const civic = vehicles[1];
  const explorer = vehicles[4];

  const paidBooking = await prisma.booking.create({
    data: {
      reference: 'C4R-20260820-DEMO',
      customerId: customer.id,
      vehicleId: civic.id,
      pickupLocationId: downtown.id,
      returnLocationId: downtown.id,
      pickupAt: daysFromNow(3),
      returnAt: daysFromNow(6),
      status: 'PAID',
      addOns: JSON.stringify([{ code: 'GPS', name: 'GPS navigation', dailyRate: 8 }]),
      baseAmount: 144,
      addOnAmount: 24,
      taxAmount: 16.8,
      totalAmount: 184.8,
    },
  });
  await prisma.payment.create({
    data: {
      bookingId: paidBooking.id,
      amount: 184.8,
      method: 'CARD',
      status: 'CAPTURED',
      authorizationCode: 'AUTH-SEED1',
    },
  });
  await prisma.vehicle.update({ where: { id: civic.id }, data: { status: 'RESERVED' } });

  const completed = await prisma.booking.create({
    data: {
      reference: 'C4R-20260701-DONE',
      customerId: amina.id,
      vehicleId: corolla.id,
      pickupLocationId: downtown.id,
      returnLocationId: downtown.id,
      pickupAt: daysFromNow(-20),
      returnAt: daysFromNow(-17),
      status: 'COMPLETED',
      addOns: JSON.stringify([]),
      baseAmount: 126,
      addOnAmount: 0,
      taxAmount: 12.6,
      totalAmount: 138.6,
    },
  });
  await prisma.payment.create({
    data: {
      bookingId: completed.id,
      amount: 138.6,
      method: 'CARD',
      status: 'CAPTURED',
      authorizationCode: 'AUTH-SEED2',
    },
  });

  const active = await prisma.booking.create({
    data: {
      reference: 'C4R-20260818-LIVE',
      customerId: amina.id,
      vehicleId: explorer.id,
      pickupLocationId: north.id,
      returnLocationId: north.id,
      pickupAt: daysFromNow(-1),
      returnAt: daysFromNow(2),
      status: 'ACTIVE',
      addOns: JSON.stringify([{ code: 'CHILD_SEAT', name: 'Child seat', dailyRate: 12 }]),
      baseAmount: 234,
      addOnAmount: 36,
      taxAmount: 27,
      totalAmount: 297,
    },
  });
  await prisma.rentalAgreement.create({
    data: {
      bookingId: active.id,
      customerId: amina.id,
      vehicleId: explorer.id,
      depositAmount: 300,
      odometerOut: 30120,
      fuelLevelOut: 'FULL',
      conditionOut: JSON.stringify(['Front bumper scuff', 'All lights working']),
      licenseVerified: true,
      checkoutAt: daysFromNow(-1),
    },
  });
  await prisma.vehicle.update({ where: { id: explorer.id }, data: { status: 'ON_RENT' } });

  console.log('Seeded Cars4Rent demo data.');
  console.log('Logins:');
  console.log('  admin@cars4rent.com / Admin123!');
  console.log('  staff@cars4rent.com / Staff123!');
  console.log('  fleet@cars4rent.com / Fleet123!');
  console.log('  manager@cars4rent.com / Manager123!');
  console.log('  customer@cars4rent.com / Customer123!');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  seed({ reset: true }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { seed };
