const { query } = require("../db/pool");

function waitingListSelect(where = "") {
  return `
    select
      w.id,
      w.patient_id as "patientId",
      w.doctor_id as "doctorId",
      d.name as "doctorName",
      w.specialization_id as "specializationId",
      sp.name as specialization,
      to_char(w.preferred_date, 'YYYY-MM-DD') as "preferredDate",
      to_char(w.preferred_start_time, 'HH24:MI') as "preferredStartTime",
      to_char(w.preferred_end_time, 'HH24:MI') as "preferredEndTime",
      w.priority,
      w.status,
      w.decline_count as "declineCount",
      w.replace_appointment_id as "replaceAppointmentId",
      to_char(w.created_at, 'YYYY-MM-DD HH24:MI') as "createdAt"
    from waiting_list_entries w
    join specializations sp on sp.id = w.specialization_id
    left join doctors d on d.id = w.doctor_id
    ${where}
    order by w.created_at asc, w.id asc
  `;
}

async function findDetailedById(id) {
  const rows = await query(waitingListSelect("where w.id = $1"), [id]);
  return rows[0] || null;
}

async function findActiveDuplicate({ patientId, doctorId, specializationId, preferredDate }) {
  const rows = await query(
    `
      select id, status
      from waiting_list_entries
      where patient_id = $1
        and specialization_id = $2
        and coalesce(doctor_id, 0) = coalesce($3::integer, 0)
        and preferred_date = $4::date
        and status in ('waiting', 'offered')
      limit 1
    `,
    [patientId, specializationId, doctorId || null, preferredDate],
  );
  return rows[0] || null;
}

async function createEntry({
  patientId,
  doctorId,
  specializationId,
  preferredDate,
  preferredStartTime = null,
  preferredEndTime = null,
  priority = "normal",
  replaceAppointmentId = null,
}) {
  const rows = await query(
    `
      insert into waiting_list_entries (
        patient_id,
        doctor_id,
        specialization_id,
        preferred_date,
        preferred_start_time,
        preferred_end_time,
        priority,
        status,
        replace_appointment_id
      )
      values ($1, $2, $3, $4::date, $5::time, $6::time, $7, 'waiting', $8)
      returning id
    `,
    [
      patientId,
      doctorId || null,
      specializationId,
      preferredDate,
      preferredStartTime || null,
      preferredEndTime || null,
      priority,
      replaceAppointmentId || null,
    ],
  );
  return findDetailedById(rows[0].id);
}

module.exports = {
  waitingListSelect,
  findDetailedById,
  findActiveDuplicate,
  createEntry,
};
