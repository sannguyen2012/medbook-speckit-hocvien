import { state, labels } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import {
  appointmentChip,
  empty,
  monogram,
  onClick,
  renderRail,
} from "../ui.js";

export async function loadSpecializations() {
  state.specializations = await api("/api/specializations");
  el("specializationFilter").innerHTML = [
    '<option value="">Tất cả chuyên khoa</option>',
    ...state.specializations.map(
      (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`,
    ),
  ].join("");

  const wlSpec = el("wlSpecialization");
  if (wlSpec) {
    wlSpec.innerHTML = [
      '<option value="">-- Không chọn (dùng theo bác sĩ) --</option>',
      ...state.specializations.map(
        (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`,
      ),
    ].join("");
  }
}

export async function loadDoctors() {
  const params = new URLSearchParams();
  if (el("specializationFilter").value) {
    params.set("specializationId", el("specializationFilter").value);
  }
  if (el("doctorSearch").value.trim()) params.set("q", el("doctorSearch").value.trim());

  state.doctors = await api(`/api/doctors?${params.toString()}`);
  updateMetric("doctorMetric", state.doctors.length);
  updateMetric("staffDoctorMetric", state.doctors.length);
  updateMetric(
    "patientSlotMetric",
    state.doctors.reduce((sum, doctor) => sum + Number(doctor.availableSlots || 0), 0),
  );

  const list = el("doctorList");
  list.innerHTML = state.doctors.length
    ? state.doctors
        .map((doctor) => {
          const free = Number(doctor.availableSlots || 0);
          return `
            <article class="doctor">
              <span class="doctor-mono" aria-hidden="true">${escapeHtml(monogram(doctor.name))}</span>
              <div class="doctor-main">
                <span class="doctor-name">${escapeHtml(doctor.name)}</span>
                <p class="doctor-meta">${escapeHtml(doctor.specialization)} · Phòng ${escapeHtml(doctor.room)}</p>
              </div>
              <p class="doctor-slots num ${free ? "" : "is-empty"}">
                <b>${escapeHtml(free)}</b>giờ trống
              </p>
              <button class="btn btn--quiet btn--sm" data-doctor="${escapeHtml(doctor.id)}">
                Xem giờ
              </button>
            </article>
          `;
        })
        .join("")
    : empty("Không có bác sĩ nào khớp bộ lọc hiện tại.");

  onClick(list, "[data-doctor]", (button) => loadSlots(Number(button.dataset.doctor)));

  const wlDoctor = el("wlDoctor");
  if (wlDoctor && !el("specializationFilter").value && !el("doctorSearch").value.trim()) {
    const previous = wlDoctor.value;
    wlDoctor.innerHTML = [
      '<option value="">-- Bất kỳ bác sĩ trong chuyên khoa --</option>',
      ...state.doctors.map(
        (doctor) =>
          `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)} · ${escapeHtml(doctor.specialization)}</option>`,
      ),
    ].join("");
    if (previous) wlDoctor.value = previous;
  }
}

export async function loadSlots(doctorId = state.selectedDoctorId) {
  if (!doctorId) return;
  state.selectedDoctorId = doctorId;

  const date = el("slotDate").value;
  const slots = await api(
    `/api/doctors/${doctorId}/slots${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  );

  const doctor = state.doctors.find((item) => item.id === doctorId);
  el("slotHint").textContent = doctor
    ? `${doctor.name} · ${doctor.specialization} · Phòng ${doctor.room}`
    : "Khung giờ còn trống";

  const list = el("slotList");
  renderRail(list, slots, {
    emptyText: "Bác sĩ này không còn giờ trống cho lựa chọn hiện tại.",
    row: (slot) => ({
      state: "is-open",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(slot.doctorName)}</span>
          <span class="rail-meta">Phòng ${escapeHtml(slot.room)} · ${escapeHtml(slot.specialization)}</span>
        </span>
        <span class="rail-actions">
          <button class="btn btn--primary btn--sm" data-book="${escapeHtml(slot.id)}">Giữ chỗ</button>
        </span>
      `,
    }),
  });

  onClick(list, "[data-book]", (button) => bookAppointment(Number(button.dataset.book)));
}

export async function bookAppointment(slotId) {
  await api("/api/appointments", {
    method: "POST",
    body: JSON.stringify({ slotId, type: el("appointmentType").value }),
  });
  toast("Đã giữ chỗ, chờ nhân viên xác nhận");
  await Promise.all([loadSlots(), loadMyAppointments(), loadDoctors()]);
}

export async function loadMyAppointments() {
  if (state.user.role !== "patient") return;

  const appointments = await api("/api/my-appointments");
  updateMetric(
    "myAppointmentMetric",
    appointments.filter((item) => item.status !== "cancelled").length,
  );

  const list = el("myAppointments");
  renderRail(list, appointments, {
    emptyText: "Bạn chưa có lịch hẹn nào. Chọn một bác sĩ để bắt đầu.",
    row: (item) => ({
      state:
        item.status === "cancelled"
          ? "is-off"
          : item.status === "confirmed"
            ? "is-done"
            : "is-pending",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(item.doctorName)}</span>
          <span class="rail-meta">
            ${escapeHtml(item.specialization)} · Phòng ${escapeHtml(item.room)} · ${escapeHtml(labels[item.type])}
          </span>
        </span>
        <span class="rail-actions">
          ${appointmentChip(item.status)}
          ${
            item.status === "cancelled"
              ? ""
              : `<button class="btn btn--danger btn--sm" data-cancel="${escapeHtml(item.id)}">Hủy</button>`
          }
        </span>
      `,
    }),
  });

  onClick(list, "[data-cancel]", (button) => cancelAppointment(Number(button.dataset.cancel)));

  const wlReplace = el("wlReplaceAppointment");
  if (wlReplace) {
    const active = appointments.filter((item) => item.status !== "cancelled");
    wlReplace.innerHTML = [
      '<option value="">-- Không thay thế lịch cũ --</option>',
      ...active.map(
        (item) =>
          `<option value="${escapeHtml(item.id)}">#${escapeHtml(item.id)} · ${escapeHtml(item.date)} ${escapeHtml(item.startTime)} · ${escapeHtml(item.doctorName)}</option>`,
      ),
    ].join("");
  }
}

export async function cancelAppointment(id) {
  await api(`/api/appointments/${id}/cancel`, { method: "POST", body: "{}" });
  toast("Đã hủy lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function registerWaitingList(event) {
  event.preventDefault();
  const box = el("wlResult");
  const doctorId = el("wlDoctor").value;
  const specializationId = el("wlSpecialization").value;
  const preferredDate = el("wlDate").value;
  const preferredStartTime = el("wlStart").value;
  const preferredEndTime = el("wlEnd").value;
  const replaceAppointmentId = el("wlReplaceAppointment").value;

  const payload = { preferredDate };
  if (doctorId) payload.doctorId = Number(doctorId);
  if (specializationId) payload.specializationId = Number(specializationId);
  if (preferredStartTime) payload.preferredStartTime = preferredStartTime;
  if (preferredEndTime) payload.preferredEndTime = preferredEndTime;
  if (replaceAppointmentId) payload.replaceAppointmentId = Number(replaceAppointmentId);

  try {
    const data = await api("/api/waiting-list", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    box.className = "wl-result";
    if (data.action === "redirect_to_booking") {
      box.classList.add("wl-result--warn");
      box.innerHTML = `
        <div class="wl-result-head">
          <span class="chip chip--pending">Còn khung giờ trống</span>
          <span>${escapeHtml(data.message)}</span>
        </div>
        <div id="wlSuggestedSlots" class="wl-result-slots rail-wrap"></div>
      `;
      const suggested = el("wlSuggestedSlots");
      renderRail(suggested, data.availableSlots || [], {
        emptyText: "Không có khung giờ gợi ý.",
        row: (slot) => ({
          state: "is-open",
          body: `
            <span class="rail-main">
              <span class="rail-title">${escapeHtml(slot.doctorName)}</span>
              <span class="rail-meta">Phòng ${escapeHtml(slot.room)} · ${escapeHtml(slot.specialization)}</span>
            </span>
            <span class="rail-actions">
              <button class="btn btn--primary btn--sm" data-book="${escapeHtml(slot.id)}">Giữ chỗ</button>
            </span>
          `,
        }),
      });
      onClick(suggested, "[data-book]", (button) => bookAppointment(Number(button.dataset.book)));
      toast(data.message);
      return;
    }

    box.classList.add("wl-result--ok");
    const targetText = data.doctorName
      ? `${data.doctorName} (${data.specialization})`
      : `Chuyên khoa ${data.specialization}`;
    const timeText =
      data.preferredStartTime && data.preferredEndTime
        ? ` · Khung giờ ${data.preferredStartTime}–${data.preferredEndTime}`
        : " · Cả ngày";
    const replaceText = data.replaceAppointmentId
      ? ` · Thay thế lịch #${data.replaceAppointmentId}`
      : "";
    box.innerHTML = `
      <div class="wl-result-head">
        <span class="chip chip--done">Đã vào danh sách chờ (#${escapeHtml(data.id)})</span>
        <span>${escapeHtml(data.message)}</span>
      </div>
      <p class="wl-result-meta">
        ${escapeHtml(targetText)} · Ngày ${escapeHtml(data.preferredDate)}${escapeHtml(timeText)}${escapeHtml(replaceText)} · Trạng thái: <b>${escapeHtml(data.status)}</b>
      </p>
    `;
    toast(data.message);
  } catch (error) {
    box.className = "wl-result wl-result--bad";
    box.innerHTML = `
      <div class="wl-result-head">
        <span class="chip chip--off">Không thể đăng ký</span>
        <span>${escapeHtml(error.message)}</span>
      </div>
    `;
    toast(error.message);
  }
}
