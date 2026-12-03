import { Pool } from "pg";
import bcrypt from "bcryptjs";

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("Error: DATABASE_URL is not set in .env");
    process.exit(1);
  }

  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  const client = await pool.connect();
  try {
    const existing = await client.query(
      `SELECT id FROM users WHERE email = 'coordinator@example.com'`
    );
    if (existing.rowCount > 0) {
      console.log("Demo data already seeded (coordinator@example.com exists).");
      return;
    }

    await client.query("BEGIN");

    const passwordHash = await bcrypt.hash("password123", 10);

    const coordRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Maya Lin', 'coordinator@example.com', $1, 'coordinator')
       RETURNING id`,
      [passwordHash]
    );
    const coordId = coordRes.rows[0].id;

    const aliceRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Alice Rivera', 'alice@example.com', $1, 'volunteer')
       RETURNING id`,
      [passwordHash]
    );
    const aliceId = aliceRes.rows[0].id;

    const bobRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Bob Patel', 'bob@example.com', $1, 'volunteer')
       RETURNING id`,
      [passwordHash]
    );
    const bobId = bobRes.rows[0].id;

    const carolRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Carol Chen', 'carol@example.com', $1, 'volunteer')
       RETURNING id`,
      [passwordHash]
    );
    const carolId = carolRes.rows[0].id;

    const pantryRes = await client.query(
      `INSERT INTO programs (name, description, created_by)
       VALUES (
         'Community Food Pantry',
         'Sort donated groceries and pack weekly family food boxes.',
         $1
       )
       RETURNING id`,
      [coordId]
    );
    const pantryId = pantryRes.rows[0].id;

    const trailRes = await client.query(
      `INSERT INTO programs (name, description, created_by)
       VALUES (
         'Weekend Trail Cleanup',
         'Maintain local park trails, clear brush, and restock trailhead stations.',
         $1
       )
       RETURNING id`,
      [coordId]
    );
    const trailId = trailRes.rows[0].id;

    const tutorRes = await client.query(
      `INSERT INTO programs (name, description, created_by)
       VALUES (
         'After-School Tutoring',
         'Homework help and reading practice for middle school students.',
         $1
       )
       RETURNING id`,
      [coordId]
    );
    const tutorId = tutorRes.rows[0].id;

    await client.query(
      `INSERT INTO programs (name, description, is_archived, created_by)
       VALUES (
         'Winter Coat Drive 2025',
         'Seasonal collection and sorting of winter coats.',
         TRUE,
         $1
       )`,
      [coordId]
    );

    await client.query(
      `INSERT INTO program_memberships (program_id, volunteer_id)
       VALUES ($1, $2), ($1, $3), ($1, $4), ($5, $2), ($5, $3), ($6, $4)`,
      [pantryId, aliceId, bobId, carolId, trailId, tutorId]
    );

    async function createShift({
      programId,
      daysOffset,
      startTime,
      durationMinutes,
      location,
      headcount,
      isClosed = false,
      closedDaysAgo = null,
    }) {
      const res = await client.query(
        `INSERT INTO shifts (
           program_id, shift_date, start_time, duration_minutes, location, required_headcount, is_closed, closed_at, created_by
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           CASE WHEN $8::int IS NOT NULL THEN NOW() - ($8::int || ' days')::interval ELSE NULL END,
           $9
         )
         RETURNING id`,
        [
          programId,
          formatDateOffset(daysOffset),
          startTime,
          durationMinutes,
          location,
          headcount,
          isClosed,
          closedDaysAgo,
          coordId,
        ]
      );
      const shiftId = res.rows[0].id;
      await client.query(
        `INSERT INTO shift_history (shift_id, event_type, actor_id)
         VALUES ($1, 'created', $2)`,
        [shiftId, coordId]
      );
      return shiftId;
    }

    // Past closed shift (this week or recent) + historical shifts for 8-week chart
    const pastShift1 = await createShift({
      programId: pantryId,
      daysOffset: -2,
      startTime: "09:00",
      durationMinutes: 120,
      location: "Main Warehouse",
      headcount: 2,
      isClosed: true,
      closedDaysAgo: 1,
    });
    await client.query(
      `INSERT INTO signups (shift_id, volunteer_id, created_by, created_at)
       VALUES ($1, $2, $2, NOW() - INTERVAL '3 days'),
              ($1, $3, $4, NOW() - INTERVAL '3 days')`,
      [pastShift1, aliceId, bobId, coordId]
    );
    await client.query(
      `INSERT INTO shift_history (shift_id, event_type, actor_id, target_user_id, old_state, new_state, note)
       VALUES
         ($1, 'signup', $2, $2, NULL, NULL, NULL),
         ($1, 'fill_state_change', $2, NULL, 'Open', 'Partially Filled', NULL),
         ($1, 'signup', $4, $3, NULL, NULL, NULL),
         ($1, 'fill_state_change', $4, NULL, 'Partially Filled', 'Filled', NULL),
         ($1, 'fill_state_change', $4, NULL, 'Filled', 'Closed', NULL),
         ($1, 'note', $4, NULL, NULL, NULL, 'Great turnout, all 120 boxes packed.')`,
      [pastShift1, aliceId, bobId, coordId]
    );

    const pastWeeksOffsets = [-10, -17, -24, -31, -38, -45];
    for (const offset of pastWeeksOffsets) {
      const sId = await createShift({
        programId: trailId,
        daysOffset: offset,
        startTime: "10:00",
        durationMinutes: 180,
        location: "North Trailhead",
        headcount: 2,
        isClosed: true,
        closedDaysAgo: Math.abs(offset) - 1,
      });
      await client.query(
        `INSERT INTO signups (shift_id, volunteer_id, created_by, created_at)
         VALUES ($1, $2, $2, NOW() + ($3::int || ' days')::interval)`,
        [sId, aliceId, offset - 2]
      );
    }

    // Understaffed shifts within the next 3 days (triggers Alerts badge!)
    await createShift({
      programId: pantryId,
      daysOffset: 1,
      startTime: "09:00",
      durationMinutes: 120,
      location: "Main Warehouse",
      headcount: 3,
    });

    const partialAlertShift = await createShift({
      programId: trailId,
      daysOffset: 2,
      startTime: "08:30",
      durationMinutes: 180,
      location: "Riverbend Park",
      headcount: 3,
    });
    await client.query(
      `INSERT INTO signups (shift_id, volunteer_id, created_by)
       VALUES ($1, $2, $2)`,
      [partialAlertShift, bobId]
    );
    await client.query(
      `INSERT INTO shift_history (shift_id, event_type, actor_id, target_user_id, old_state, new_state)
       VALUES
         ($1, 'signup', $2, $2, NULL, NULL),
         ($1, 'fill_state_change', $2, NULL, 'Open', 'Partially Filled')`,
      [partialAlertShift, bobId]
    );

    // Filled upcoming shift
    const filledShift = await createShift({
      programId: tutorId,
      daysOffset: 4,
      startTime: "15:30",
      durationMinutes: 90,
      location: "Public Library Room B",
      headcount: 1,
    });
    await client.query(
      `INSERT INTO signups (shift_id, volunteer_id, created_by)
       VALUES ($1, $2, $2)`,
      [filledShift, carolId]
    );
    await client.query(
      `INSERT INTO shift_history (shift_id, event_type, actor_id, target_user_id, old_state, new_state)
       VALUES
         ($1, 'signup', $2, $2, NULL, NULL),
         ($1, 'fill_state_change', $2, NULL, 'Open', 'Filled')`,
      [filledShift, carolId]
    );

    // Additional upcoming shifts for pagination & filtering
    await createShift({
      programId: pantryId,
      daysOffset: 7,
      startTime: "13:00",
      durationMinutes: 120,
      location: "Eastside Annex",
      headcount: 4,
    });
    await createShift({
      programId: trailId,
      daysOffset: 9,
      startTime: "09:00",
      durationMinutes: 150,
      location: "Cedar Ridge Trail",
      headcount: 5,
    });
    await createShift({
      programId: tutorId,
      daysOffset: 11,
      startTime: "16:00",
      durationMinutes: 90,
      location: "Public Library Room A",
      headcount: 2,
    });

    await client.query("COMMIT");
    console.log("Demo data seeded successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to seed database:", error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
