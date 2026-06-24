import fetch from "node-fetch";

const RIGHTS_PROVIDER_ID = "a050e8ab-47ca-46a1-a5b2-be7838a439e3"; // your userId
const PURCHASE_URL = `https://ticketing-api.eintrachttech.de/index.php/api/v1/frontend/purchasing/event/${process.env.EVENT_ID}/place?salesChannel=web`;
const TICKET_URL = `https://ticketing-api.eintrachttech.de/index.php/api/v1/frontend/purchasing/event/${process.env.EVENT_ID}/availablePlaces?salesChannel=web&serializerGroup=id_only&userId=${USER_ID}`;

const reservedSeats = []; // track booked seats info
const alreadyBookedSeats = new Set(); // track booked seat IDs to avoid duplicates

async function checkAvailability(token) {
  try {
    const res = await fetch(TICKET_URL, {
      headers: {
        Authorization: "Bearer " + token,
        Accept: "*/*",
      },
    });

    if (!res.ok) {
      console.error("API request failed:", res.status, res.statusText);
      return null;
    }

    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Error fetching availability:", err);
    return null;
  }
}

async function bookSeat(token, seatId) {
  // skip already booked seats
  if (alreadyBookedSeats.has(seatId)) {
    return null;
  }

  const body = {
    blockType: "seating",
    rightsProviderId: RIGHTS_PROVIDER_ID,
    seatId,
  };

  try {
    const res = await fetch(PURCHASE_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Accept: "*/*",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.error("Booking failed:", res.status, res.statusText);
      const text = await res.text();
      console.error("Response:", text);
      return null;
    }

    const data = await res.json();
    console.log("🎟️ Successfully booked:", data);

    if (data?.places?.[0]) {
      const p = data.places[0];
      reservedSeats.push({
        seatId: p.seatId,
        block: p.blockLabel,
        row: p.rowLabel,
        seat: parseInt(p.seatLabel, 10),
      });
      alreadyBookedSeats.add(p.seatId);
    }

    return data;
  } catch (err) {
    console.error("Error booking seat:", err);
    return null;
  }
}

async function releaseSeats(token, seatsToRelease) {
  if (!seatsToRelease.length) return;

  const releaseUrl = `https://ticketing-api.eintrachttech.de/index.php/api/v1/frontend/purchasing/event/${process.env.EVENT_ID}/places?salesChannel=web`;

  try {
    const res = await fetch(releaseUrl, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Accept: "*/*",
      },
      body: JSON.stringify({ placesIds: [] }), // empty array releases all passed seats
    });

    if (!res.ok) {
      console.error("Failed to release seats:", res.status, res.statusText);
    } else {
      console.log(
        "🗑️ Released seats:",
        seatsToRelease.map((s) => s.seatId)
      );
      // remove released seats from reservedSeats & bookedSeatIds
      seatsToRelease.forEach((s) => {
        const idx = reservedSeats.findIndex((r) => r.seatId === s.seatId);
        if (idx !== -1) reservedSeats.splice(idx, 1);
      });
    }
  } catch (err) {
    console.error("Error releasing seats:", err);
  }
}

export async function pollAvailability(token, intervalMs = 2000) {
  while (true) {
    const availability = await checkAvailability(token);
    const seats = availability?.seats ?? [];

    if (seats.length > 0) {
      console.log(
        "✅ Seats available:",
        seats.map((s) => s.id)
      );

      // filter out already booked seats
      const seatsToBook = seats.filter((s) => !alreadyBookedSeats.has(s.id));

      // book all new seats in parallel
      const bookingPromises = seatsToBook.map((seat) =>
        bookSeat(token, seat.id)
      );
      await Promise.all(bookingPromises);

      // check neighbor condition
      let foundNeighbor = false;
      for (const seatA of reservedSeats) {
        const neighbor = reservedSeats.find(
          (seatB) =>
            seatB.block === seatA.block &&
            seatB.row === seatA.row &&
            seatB.seat !== seatA.seat &&
            Math.abs(seatB.seat - seatA.seat) === 1
        );
        if (neighbor) {
          console.log("\n🎉 Two neighboring seats found:", neighbor, seatA);
          foundNeighbor = true;
          break;
        }
      }

      // no neighbours found
      releaseSeats(token, reservedSeats);
    } else {
      console.log("No seats available yet...");
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
