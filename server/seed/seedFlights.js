const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Flight = require('../models/Flight');
const User = require('../models/User');

dotenv.config();

function buildDeparture(daysFromToday, hourLocal, minuteLocal = 0) {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysFromToday,
    hourLocal,
    minuteLocal,
    0,
    0
  );
}

function buildFlightSchedule({ daysFromToday, hourLocal, minuteLocal = 0, durationMinutes, ...rest }) {
  const departureTime = buildDeparture(daysFromToday, hourLocal, minuteLocal);
  const arrivalTime = new Date(departureTime.getTime() + durationMinutes * 60 * 1000);
  return {
    ...rest,
    departureTime,
    arrivalTime,
  };
}

// Covers all 6 Home page popular routes on tomorrow's default search date (Day +1),
// plus additional departures across upcoming days for date switching and refund tiers.
const flights = [
  buildFlightSchedule({
    flightNumber: 'SKY-101',
    aircraftType: 'Boeing 737-800',
    sourceAirport: 'BLR',
    destinationAirport: 'DEL',
    daysFromToday: 1,
    hourLocal: 8,
    minuteLocal: 30,
    durationMinutes: 165,
    baseFare: 4500,
    taxes: 350,
    businessMultiplier: 1.6,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-102',
    aircraftType: 'Airbus A320neo',
    sourceAirport: 'BLR',
    destinationAirport: 'DEL',
    daysFromToday: 1,
    hourLocal: 18,
    minuteLocal: 30,
    durationMinutes: 165,
    baseFare: 5200,
    taxes: 350,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-103',
    aircraftType: 'Boeing 737-800',
    sourceAirport: 'BLR',
    destinationAirport: 'DEL',
    daysFromToday: 2,
    hourLocal: 9,
    minuteLocal: 30,
    durationMinutes: 165,
    baseFare: 4600,
    taxes: 350,
    businessMultiplier: 1.6,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-104',
    aircraftType: 'Airbus A320neo',
    sourceAirport: 'BLR',
    destinationAirport: 'DEL',
    daysFromToday: 2,
    hourLocal: 19,
    minuteLocal: 30,
    durationMinutes: 165,
    baseFare: 5300,
    taxes: 350,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-205',
    aircraftType: 'Boeing 737 Max 8',
    sourceAirport: 'BOM',
    destinationAirport: 'GOI',
    daysFromToday: 1,
    hourLocal: 10,
    minuteLocal: 15,
    durationMinutes: 75,
    baseFare: 2900,
    taxes: 250,
    businessMultiplier: 1.4,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-206',
    aircraftType: 'Airbus A320neo',
    sourceAirport: 'BOM',
    destinationAirport: 'GOI',
    daysFromToday: 3,
    hourLocal: 15,
    minuteLocal: 30,
    durationMinutes: 75,
    baseFare: 3100,
    taxes: 250,
    businessMultiplier: 1.4,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-308',
    aircraftType: 'Airbus A321neo',
    sourceAirport: 'DEL',
    destinationAirport: 'BOM',
    daysFromToday: 1,
    hourLocal: 13,
    minuteLocal: 30,
    durationMinutes: 130,
    baseFare: 4200,
    taxes: 350,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-309',
    aircraftType: 'Boeing 737-800',
    sourceAirport: 'DEL',
    destinationAirport: 'BOM',
    daysFromToday: 4,
    hourLocal: 19,
    minuteLocal: 0,
    durationMinutes: 130,
    baseFare: 4400,
    taxes: 350,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-412',
    aircraftType: 'Boeing 737-800',
    sourceAirport: 'BLR',
    destinationAirport: 'BOM',
    daysFromToday: 1,
    hourLocal: 16,
    minuteLocal: 0,
    durationMinutes: 100,
    baseFare: 3600,
    taxes: 300,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-413',
    aircraftType: 'Airbus A320neo',
    sourceAirport: 'BLR',
    destinationAirport: 'BOM',
    daysFromToday: 2,
    hourLocal: 8,
    minuteLocal: 45,
    durationMinutes: 100,
    baseFare: 3800,
    taxes: 300,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-515',
    aircraftType: 'Airbus A320',
    sourceAirport: 'HYD',
    destinationAirport: 'DEL',
    daysFromToday: 1,
    hourLocal: 11,
    minuteLocal: 30,
    durationMinutes: 135,
    baseFare: 3900,
    taxes: 320,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-516',
    aircraftType: 'Boeing 737 Max 8',
    sourceAirport: 'HYD',
    destinationAirport: 'DEL',
    daysFromToday: 3,
    hourLocal: 17,
    minuteLocal: 45,
    durationMinutes: 135,
    baseFare: 4100,
    taxes: 320,
    businessMultiplier: 1.5,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-620',
    aircraftType: 'Airbus A321neo',
    sourceAirport: 'MAA',
    destinationAirport: 'DEL',
    daysFromToday: 1,
    hourLocal: 20,
    minuteLocal: 0,
    durationMinutes: 170,
    baseFare: 4800,
    taxes: 350,
    businessMultiplier: 1.6,
  }),
  buildFlightSchedule({
    flightNumber: 'SKY-621',
    aircraftType: 'Boeing 737-800',
    sourceAirport: 'MAA',
    destinationAirport: 'DEL',
    daysFromToday: 5,
    hourLocal: 10,
    minuteLocal: 30,
    durationMinutes: 170,
    baseFare: 5000,
    taxes: 350,
    businessMultiplier: 1.6,
  }),
];

function generateSeats(baseFare, businessMultiplier = 1.5, businessRows = 2, businessCols = 2, economyRows = 8, economyCols = 6) {
  const seats = [];
  const colLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
  const numBaseFare = Number(baseFare);
  const numMultiplier = Number(businessMultiplier) || 1.5;
  const businessPrice = Math.round(numBaseFare * numMultiplier);

  for (let row = 1; row <= businessRows; row++) {
    for (let col = 0; col < businessCols; col++) {
      const seatType = (col === 0 || col === businessCols - 1) ? 'WINDOW' : 'AISLE';
      seats.push({
        seatNumber: `B${row}${colLabels[col]}`,
        seatClass: 'BUSINESS',
        seatType,
        seatStatus: 'AVAILABLE',
        price: seatType === 'WINDOW' ? businessPrice + 150 : businessPrice,
      });
    }
  }

  const economyPrice = numBaseFare;
  for (let row = 1; row <= economyRows; row++) {
    for (let col = 0; col < economyCols; col++) {
      let seatType = 'MIDDLE';
      if (col === 0 || col === economyCols - 1) seatType = 'WINDOW';
      else if (col === 1 || col === economyCols - 2) seatType = 'AISLE';
      seats.push({
        seatNumber: `E${row}${colLabels[col]}`,
        seatClass: 'ECONOMY',
        seatType,
        seatStatus: 'AVAILABLE',
        price: seatType === 'WINDOW' ? economyPrice + 150 : economyPrice,
      });
    }
  }
  return seats;
}

async function seed() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/skytrip';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB for seeding');

    await Flight.deleteMany({});
    console.log('🧹 Cleared existing flight catalog');

    const flightsWithSeats = flights.map((flight) => ({
      ...flight,
      seats: generateSeats(flight.baseFare, flight.businessMultiplier),
    }));

    const created = await Flight.insertMany(flightsWithSeats);
    console.log(`✅ Seeded ${created.length} flights with full seat layouts into Skytrip catalog!`);

    // ── Seed Default Admin Account ──────────────────────────
    await User.deleteOne({ email: 'admin@skytrip.com' });
    const adminUser = new User({
      name: 'Skytrip Operations Admin',
      email: 'admin@skytrip.com',
      password: 'Admin@123',
      phone: '9876543210',
      role: 'ADMIN',
      walletBalance: 100000.00,
    });
    await adminUser.save();
    console.log('✅ Default Admin seeded: admin@skytrip.com (Password: Admin@123)');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Seeding failed: ${error.message}`);
    process.exit(1);
  }
}

seed();

