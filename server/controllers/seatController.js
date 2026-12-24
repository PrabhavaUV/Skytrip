const mongoose = require('mongoose');
const Flight = require('../models/Flight');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Hold Selected Seats for 5 Minutes (Atomic & User-Scoped)
 * POST /api/seats/hold
 * Body: { flightId: string, seatNumbers: string[] }
 */
const holdSeats = async (req, res, next) => {
  try {
    const { flightId, seatNumbers } = req.body;

    if (!flightId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'flightId and a non-empty array of seatNumbers are required',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected',
      });
    }

    if (!isValidId(flightId)) {
      return res.status(404).json({
        success: false,
        message: 'Flight not found',
      });
    }

    const uniqueSeats = [...new Set(seatNumbers)];
    if (uniqueSeats.length !== seatNumbers.length) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate seat numbers in request',
      });
    }

    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const holdDurationMs = 5 * 60 * 1000;
    const heldUntil = new Date(now.getTime() + holdDurationMs);

    // Atomically lock every requested seat only if all are currently AVAILABLE or expired HOLD
    const updatedFlight = await Flight.findOneAndUpdate(
      {
        _id: flightId,
        seats: {
          $all: uniqueSeats.map((seatNum) => ({
            $elemMatch: {
              seatNumber: seatNum,
              $or: [
                { seatStatus: 'AVAILABLE' },
                { seatStatus: 'HOLD', heldUntil: { $lt: now } },
              ],
            },
          })),
        },
      },
      {
        $set: {
          'seats.$[target].seatStatus': 'HOLD',
          'seats.$[target].heldUntil': heldUntil,
          'seats.$[target].heldBy': userObjectId,
        },
      },
      {
        arrayFilters: [{ 'target.seatNumber': { $in: uniqueSeats } }],
        new: true,
      }
    );

    if (!updatedFlight) {
      const flight = await Flight.findById(flightId);
      if (!flight) {
        return res.status(404).json({
          success: false,
          message: 'Flight not found',
        });
      }

      for (const seatNum of uniqueSeats) {
        const seat = flight.seats.find((s) => s.seatNumber === seatNum);
        if (!seat) {
          return res.status(404).json({
            success: false,
            message: `Seat ${seatNum} does not exist on this flight`,
          });
        }
        const isExpiredHold =
          seat.seatStatus === 'HOLD' && seat.heldUntil && new Date(seat.heldUntil) < now;
        if (seat.seatStatus !== 'AVAILABLE' && !isExpiredHold) {
          return res.status(409).json({
            success: false,
            message: `Seat ${seatNum} is not available`,
          });
        }
      }

      return res.status(409).json({
        success: false,
        message: 'One or more seats are no longer available',
      });
    }

    return res.status(200).json({
      success: true,
      heldSeats: uniqueSeats,
      heldUntil: heldUntil.toISOString(),
      holdDurationSeconds: 300,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Release Held Seats (Only Allowed for the Holding User)
 * POST /api/seats/release
 * Body: { flightId: string, seatNumbers: string[] }
 */
const releaseSeats = async (req, res, next) => {
  try {
    const { flightId, seatNumbers } = req.body;

    if (!flightId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'flightId and a non-empty array of seatNumbers are required',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected',
      });
    }

    if (!isValidId(flightId)) {
      return res.status(404).json({
        success: false,
        message: 'Flight not found',
      });
    }

    const uniqueSeats = [...new Set(seatNumbers)];
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();

    // Atomically release only if every requested seat is owned by req.user.id, expired, or already AVAILABLE
    const releasedFlight = await Flight.findOneAndUpdate(
      {
        _id: flightId,
        seats: {
          $all: uniqueSeats.map((seatNum) => ({
            $elemMatch: {
              seatNumber: seatNum,
              $or: [
                { seatStatus: 'AVAILABLE' },
                { seatStatus: 'HOLD', heldBy: userObjectId },
                { seatStatus: 'HOLD', heldUntil: { $lt: now } },
              ],
            },
          })),
        },
      },
      {
        $set: {
          'seats.$[target].seatStatus': 'AVAILABLE',
          'seats.$[target].heldUntil': null,
          'seats.$[target].heldBy': null,
        },
      },
      {
        arrayFilters: [{ 'target.seatNumber': { $in: uniqueSeats } }],
        new: true,
      }
    );

    if (!releasedFlight) {
      const flight = await Flight.findById(flightId);
      if (!flight) {
        return res.status(404).json({
          success: false,
          message: 'Flight not found',
        });
      }

      for (const seatNum of uniqueSeats) {
        const seat = flight.seats.find((s) => s.seatNumber === seatNum);
        if (!seat) {
          return res.status(404).json({
            success: false,
            message: `Seat ${seatNum} does not exist on this flight`,
          });
        }
        if (seat.seatStatus === 'BOOKED') {
          return res.status(409).json({
            success: false,
            message: `Seat ${seatNum} is already booked and cannot be released`,
          });
        }
        const isActivelyHeld =
          seat.seatStatus === 'HOLD' && seat.heldUntil && new Date(seat.heldUntil) > now;
        if (isActivelyHeld && (!seat.heldBy || seat.heldBy.toString() !== req.user.id)) {
          return res.status(403).json({
            success: false,
            message: `Seat ${seatNum} is held by another user and cannot be released`,
          });
        }
      }

      return res.status(409).json({
        success: false,
        message: 'Could not release requested seats',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Seats released successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  holdSeats,
  releaseSeats,
};
