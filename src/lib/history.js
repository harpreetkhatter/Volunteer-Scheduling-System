export async function recordHistoryEvent(
  dbClient,
  {
    shiftId,
    eventType,
    actorId,
    targetUserId = null,
    oldState = null,
    newState = null,
    note = null,
  }
) {
  await dbClient.query(
    `INSERT INTO shift_history (
       shift_id, event_type, actor_id, target_user_id, old_state, new_state, note
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [shiftId, eventType, actorId, targetUserId, oldState, newState, note]
  );
}
