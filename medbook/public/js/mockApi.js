import { state } from "./state.js";

const STORAGE_KEY = "medbookDemoDbV1";

function shiftDate(days) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function createInitialDb() {
  const d0 = shiftDate(0);
  const d1 = shiftDate(1);
  const d2 = shiftDate(2);

  return {
    seedDate: d0,
    patients: [
      { id: 1, name: "Nguyễn Minh An", phone: "0901 000 001" },
      { id: 2, name: "Trần Hà Linh", phone: "0901 000 002" },
      { id: 3, name: "Lê Quang Huy", phone: "0901 000 003" },
      { id: 4, name: "Phạm Thảo Nhi", phone: "0901 000 004" },
      { id: 5, name: "Đỗ Hoàng Nam", phone: "0901 000 005" },
    ],
    users: [
      { id: 1, name: "Nguyễn Minh An", email: "an@medbook.local", role: "patient", patientId: 1 },
      { id: 2, name: "Điều phối viên Mai", email: "mai.staff@medbook.local", role: "staff", patientId: null },
      { id: 3, name: "Trần Hà Linh", email: "linh@medbook.local", role: "patient", patientId: 2 },
      { id: 4, name: "Lê Quang Huy", email: "huy@medbook.local", role: "patient", patientId: 3 },
      { id: 5, name: "Phạm Thảo Nhi", email: "nhi@medbook.local", role: "patient", patientId: 4 },
      { id: 6, name: "Đỗ Hoàng Nam", email: "nam@medbook.local", role: "patient", patientId: 5 },
      { id: 7, name: "Trưởng ca Khánh", email: "khanh.staff@medbook.local", role: "staff", patientId: null },
      { id: 8, name: "Lễ tân Lan", email: "lan.staff@medbook.local", role: "staff", patientId: null },
    ],
    specializations: [
      { id: 1, name: "Tim mạch" },
      { id: 2, name: "Da liễu" },
      { id: 3, name: "Nhi khoa" },
      { id: 4, name: "Tai mũi họng" },
      { id: 5, name: "Cơ xương khớp" },
    ],
    doctors: [
      { id: 1, name: "BS. Phạm Mạnh Hùng", title: "Chuyên khoa Tim mạch", room: "A-201", specializationId: 1 },
      { id: 2, name: "BS. Nguyễn Thu Mai", title: "Chuyên khoa Da liễu", room: "B-105", specializationId: 2 },
      { id: 3, name: "BS. Lê Minh Quân", title: "Chuyên khoa Nhi khoa", room: "C-302", specializationId: 3 },
      { id: 4, name: "BS. Hoàng Anh Tuấn", title: "Tư vấn Tim mạch", room: "A-204", specializationId: 1 },
      { id: 5, name: "BS. Vũ Ngọc Hà", title: "Tai mũi họng", room: "B-210", specializationId: 4 },
      { id: 6, name: "BS. Đặng Quốc Bảo", title: "Cơ xương khớp", room: "C-118", specializationId: 5 },
    ],
    slots: [
      { id: 1, doctorId: 1, date: d0, startTime: "08:00", endTime: "08:30", status: "available" },
      { id: 2, doctorId: 1, date: d0, startTime: "08:30", endTime: "09:00", status: "booked" },
      { id: 3, doctorId: 1, date: d1, startTime: "09:00", endTime: "09:30", status: "available" },
      { id: 4, doctorId: 2, date: d0, startTime: "10:00", endTime: "10:30", status: "available" },
      { id: 5, doctorId: 2, date: d1, startTime: "10:30", endTime: "11:00", status: "available" },
      { id: 6, doctorId: 3, date: d0, startTime: "14:00", endTime: "14:30", status: "available" },
      { id: 7, doctorId: 4, date: d0, startTime: "15:00", endTime: "15:30", status: "booked" },
      { id: 8, doctorId: 4, date: d1, startTime: "15:30", endTime: "16:00", status: "available" },
      { id: 9, doctorId: 5, date: d0, startTime: "09:30", endTime: "10:00", status: "available" },
      { id: 10, doctorId: 5, date: d1, startTime: "13:30", endTime: "14:00", status: "available" },
      { id: 11, doctorId: 6, date: d0, startTime: "16:00", endTime: "16:30", status: "available" },
      { id: 12, doctorId: 6, date: d2, startTime: "08:00", endTime: "08:30", status: "available" },
    ],
    appointments: [
      { id: 1, patientId: 1, slotId: 2, status: "booked", type: "in_person" },
      { id: 2, patientId: 2, slotId: 7, status: "confirmed", type: "online" },
    ],
    waitingList: [],
  };
}

let didReset = false;

function loadDb() {
  const params = new URLSearchParams(window.location.search);
  if (!didReset && params.get("reset") === "1") {
    didReset = true;
    localStorage.removeItem(STORAGE_KEY);
    params.delete("reset");
    const qs = params.toString();
    const cleanUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", cleanUrl);
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.seedDate === shiftDate(0)) return parsed;
    } catch (_error) {
      // Ignore corrupt storage and re-seed below.
    }
  }
  const fresh = createInitialDb();
  saveDb(fresh);
  return fresh;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function parseBody(options) {
  if (!options || !options.body) return {};
  return typeof options.body === "string" ? JSON.parse(options.body) : options.body;
}

function requireUser(db) {
  const userId = state.user ? Number(state.user.id) : null;
  const user = db.users.find((item) => item.id === userId);
  if (!user) throw new Error("Vui lòng đăng nhập.");
  return user;
}

function decorateSlot(db, slot) {
  const doctor = db.doctors.find((item) => item.id === slot.doctorId);
  const spec = doctor
    ? db.specializations.find((item) => item.id === doctor.specializationId)
    : null;
  return {
    ...slot,
    doctorName: doctor ? doctor.name : "",
    room: doctor ? doctor.room : "",
    specialization: spec ? spec.name : "",
  };
}

function decorateAppointment(db, appt) {
  const slot = db.slots.find((item) => item.id === appt.slotId);
  const doctor = slot ? db.doctors.find((item) => item.id === slot.doctorId) : null;
  const spec = doctor
    ? db.specializations.find((item) => item.id === doctor.specializationId)
    : null;
  const patient = db.patients.find((item) => item.id === appt.patientId);
  return {
    ...appt,
    date: slot ? slot.date : "",
    startTime: slot ? slot.startTime : "",
    endTime: slot ? slot.endTime : "",
    doctorId: doctor ? doctor.id : null,
    doctorName: doctor ? doctor.name : "",
    room: doctor ? doctor.room : "",
    specialization: spec ? spec.name : "",
    patientName: patient ? patient.name : "",
    patientPhone: patient ? patient.phone : "",
  };
}

function byDateTime(a, b) {
  return `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`);
}

function currentTimeHHMM() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function timesOverlap(startA, endA, startB, endB) {
  if (!startA || !endA) return true;
  return startA < endB && startB < endA;
}

export function isDemoMockMode() {
  const host = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get("demo") === "1" ||
    window.location.protocol === "file:" ||
    host.endsWith(".github.io")
  );
}

export async function mockApi(path, options = {}) {
  const db = loadDb();
  const method = (options.method || "GET").toUpperCase();
  const url = new URL(path, "http://medbook.local");
  const pathname = url.pathname;
  const query = url.searchParams;
  const body = parseBody(options);

  if (method === "GET" && pathname === "/api/demo-users") {
    return db.users;
  }

  if (method === "POST" && pathname === "/api/demo-login") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = db.users.find((item) => item.email.toLowerCase() === email);
    if (!user || password !== "demo123") {
      throw new Error("Sai email hoặc mật khẩu demo (dùng demo123).");
    }
    return { user };
  }

  if (method === "GET" && pathname === "/api/me") {
    return requireUser(db);
  }

  if (method === "GET" && pathname === "/api/specializations") {
    return db.specializations;
  }

  if (method === "GET" && pathname === "/api/doctors") {
    const specId = query.get("specializationId") ? Number(query.get("specializationId")) : null;
    const q = (query.get("q") || "").trim().toLowerCase();
    return db.doctors
      .map((doctor) => {
        const spec = db.specializations.find((item) => item.id === doctor.specializationId);
        const availableSlots = db.slots.filter(
          (slot) => slot.doctorId === doctor.id && slot.status === "available",
        ).length;
        return {
          ...doctor,
          specialization: spec ? spec.name : "",
          availableSlots,
        };
      })
      .filter((doctor) => {
        if (specId && doctor.specializationId !== specId) return false;
        if (!q) return true;
        return [doctor.name, doctor.title, doctor.room, doctor.specialization]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }

  const doctorSlotsMatch = pathname.match(/^\/api\/doctors\/(\d+)\/slots$/);
  if (method === "GET" && doctorSlotsMatch) {
    const doctorId = Number(doctorSlotsMatch[1]);
    const date = query.get("date");
    return db.slots
      .filter(
        (slot) =>
          slot.doctorId === doctorId &&
          slot.status === "available" &&
          (!date || slot.date === date),
      )
      .map((slot) => decorateSlot(db, slot))
      .sort(byDateTime);
  }

  if (method === "GET" && pathname === "/api/my-appointments") {
    const user = requireUser(db);
    if (user.role !== "patient") throw new Error("Chỉ bệnh nhân mới xem được mục này.");
    return db.appointments
      .filter((appt) => appt.patientId === user.patientId)
      .map((appt) => decorateAppointment(db, appt))
      .sort(byDateTime);
  }

  if (method === "POST" && pathname === "/api/appointments") {
    const user = requireUser(db);
    if (user.role !== "patient") throw new Error("Chỉ bệnh nhân mới được đặt lịch.");
    const slotId = Number(body.slotId);
    const type = body.type === "online" ? "online" : "in_person";
    const slot = db.slots.find((item) => item.id === slotId);
    if (!slot || slot.status !== "available") {
      throw new Error("Khung giờ này đã được đặt hoặc không còn trống.");
    }
    slot.status = "booked";
    const nextId = db.appointments.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created = { id: nextId, patientId: user.patientId, slotId, status: "booked", type };
    db.appointments.push(created);
    saveDb(db);
    return decorateAppointment(db, created);
  }

  const cancelMatch = pathname.match(/^\/api\/appointments\/(\d+)\/cancel$/);
  if (method === "POST" && cancelMatch) {
    const user = requireUser(db);
    const id = Number(cancelMatch[1]);
    const appt = db.appointments.find((item) => item.id === id);
    if (!appt) throw new Error("Không tìm thấy lịch hẹn.");
    if (user.role === "patient" && appt.patientId !== user.patientId) {
      throw new Error("Bạn không có quyền hủy lịch hẹn này.");
    }
    if (appt.status === "cancelled") throw new Error("Lịch hẹn đã được hủy trước đó.");
    appt.status = "cancelled";
    const slot = db.slots.find((item) => item.id === appt.slotId);
    if (slot) slot.status = "available";
    saveDb(db);
    return decorateAppointment(db, appt);
  }

  const confirmMatch = pathname.match(/^\/api\/appointments\/(\d+)\/confirm$/);
  if (method === "POST" && confirmMatch) {
    const user = requireUser(db);
    if (user.role !== "staff") throw new Error("Chỉ nhân viên mới được xác nhận lịch.");
    const id = Number(confirmMatch[1]);
    const appt = db.appointments.find((item) => item.id === id);
    if (!appt) throw new Error("Không tìm thấy lịch hẹn.");
    if (appt.status !== "booked") throw new Error("Chỉ xác nhận được lịch đang chờ.");
    appt.status = "confirmed";
    saveDb(db);
    return decorateAppointment(db, appt);
  }

  if (method === "GET" && pathname === "/api/appointments") {
    const user = requireUser(db);
    if (user.role !== "staff") throw new Error("Chỉ nhân viên mới xem được danh sách này.");
    const date = query.get("date");
    return db.appointments
      .map((appt) => decorateAppointment(db, appt))
      .filter((appt) => !date || appt.date === date)
      .sort(byDateTime);
  }

  if (method === "GET" && pathname === "/api/slots") {
    const user = requireUser(db);
    if (user.role !== "staff") throw new Error("Chỉ nhân viên mới xem được lịch làm việc.");
    const date = query.get("date");
    return db.slots
      .filter((slot) => !date || slot.date === date)
      .map((slot) => decorateSlot(db, slot))
      .sort(byDateTime);
  }

  if (method === "POST" && pathname === "/api/slots") {
    const user = requireUser(db);
    if (user.role !== "staff") throw new Error("Chỉ nhân viên mới được thêm khung giờ.");
    const doctorId = Number(body.doctorId);
    const { date, startTime, endTime } = body;
    if (!doctorId || !date || !startTime || !endTime) {
      throw new Error("Vui lòng điền đủ bác sĩ, ngày và giờ.");
    }
    if (startTime >= endTime) {
      throw new Error("Giờ kết thúc phải sau giờ bắt đầu.");
    }
    const exists = db.slots.some(
      (slot) =>
        slot.doctorId === doctorId &&
        slot.date === date &&
        slot.startTime === startTime &&
        slot.endTime === endTime,
    );
    if (exists) throw new Error("Khung giờ này đã tồn tại.");
    const nextId = db.slots.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created = { id: nextId, doctorId, date, startTime, endTime, status: "available" };
    db.slots.push(created);
    saveDb(db);
    return decorateSlot(db, created);
  }

  const slotMatch = pathname.match(/^\/api\/slots\/(\d+)$/);
  if (method === "PUT" && slotMatch) {
    const user = requireUser(db);
    if (user.role !== "staff") throw new Error("Chỉ nhân viên mới được cập nhật khung giờ.");
    const id = Number(slotMatch[1]);
    const slot = db.slots.find((item) => item.id === id);
    if (!slot) throw new Error("Không tìm thấy khung giờ.");
    if (body.status === "available") {
      const hasActiveAppt = db.appointments.some(
        (appt) => appt.slotId === slot.id && appt.status !== "cancelled",
      );
      if (hasActiveAppt) {
        throw new Error("Khung giờ đang có lịch hẹn hoạt động, hãy hủy lịch hẹn trước.");
      }
    }
    if (body.status === "available" || body.status === "booked") {
      slot.status = body.status;
    }
    saveDb(db);
    return decorateSlot(db, slot);
  }

  if (method === "POST" && pathname === "/api/waiting-list") {
    const user = requireUser(db);
    if (user.role !== "patient") {
      throw new Error("Chỉ bệnh nhân mới được đăng ký danh sách chờ.");
    }
    if (!user.patientId) {
      throw new Error("Tài khoản không gắn hồ sơ bệnh nhân");
    }

    const todayStr = shiftDate(0);
    const nowTime = currentTimeHHMM();
    const preferredDate = String(body.preferredDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      throw new Error("Ngày khám không hợp lệ (định dạng YYYY-MM-DD)");
    }
    if (preferredDate < todayStr) {
      throw new Error("Ngày khám không được nằm trong quá khứ");
    }

    const doctorId = body.doctorId ? Number(body.doctorId) : null;
    const specializationId = body.specializationId ? Number(body.specializationId) : null;
    if (!doctorId && !specializationId) {
      throw new Error("Cần chọn bác sĩ hoặc chuyên khoa");
    }

    const startTime = body.preferredStartTime ? String(body.preferredStartTime).trim() : null;
    const endTime = body.preferredEndTime ? String(body.preferredEndTime).trim() : null;
    if (startTime || endTime) {
      if (!startTime || !endTime) {
        throw new Error("Cần cung cấp đầy đủ giờ bắt đầu và giờ kết thúc");
      }
      if (endTime <= startTime) {
        throw new Error("Giờ kết thúc phải lớn hơn giờ bắt đầu");
      }
      if (preferredDate === todayStr && endTime <= nowTime) {
        throw new Error("Khung giờ khám mong muốn đã trôi qua");
      }
    }

    let doctor = null;
    let resolvedSpecId = specializationId;
    if (doctorId) {
      doctor = db.doctors.find((item) => item.id === doctorId);
      if (!doctor) throw new Error("Không tìm thấy bác sĩ");
      if (specializationId && doctor.specializationId !== specializationId) {
        throw new Error("Bác sĩ không thuộc chuyên khoa đã chọn");
      }
      resolvedSpecId = doctor.specializationId;
    }
    const spec = db.specializations.find((item) => item.id === resolvedSpecId);
    if (!spec) throw new Error("Không tìm thấy chuyên khoa");

    const replaceAppointmentId = body.replaceAppointmentId
      ? Number(body.replaceAppointmentId)
      : null;
    if (replaceAppointmentId) {
      const existing = db.appointments.find((item) => item.id === replaceAppointmentId);
      if (!existing) throw new Error("Không tìm thấy lịch hẹn cần thay thế");
      if (existing.patientId !== user.patientId) {
        throw new Error("Không đủ quyền thao tác trên lịch hẹn này");
      }
      if (!["booked", "confirmed"].includes(existing.status)) {
        throw new Error("Lịch hẹn cần thay thế không còn hoạt động");
      }
      const existingSlot = db.slots.find((item) => item.id === existing.slotId);
      if (existingSlot && preferredDate > existingSlot.date) {
        throw new Error("Ngày chờ khám phải sớm hơn hoặc cùng ngày với lịch hẹn hiện tại");
      }
      if (
        existingSlot &&
        preferredDate === existingSlot.date &&
        startTime &&
        startTime >= existingSlot.startTime
      ) {
        throw new Error("Khung giờ chờ phải sớm hơn lịch hẹn hiện tại");
      }
    }

    const hasConflict = db.appointments.some((appt) => {
      if (appt.patientId !== user.patientId) return false;
      if (!["booked", "confirmed"].includes(appt.status)) return false;
      if (replaceAppointmentId && appt.id === replaceAppointmentId) return false;
      const slot = db.slots.find((item) => item.id === appt.slotId);
      if (!slot || slot.date !== preferredDate) return false;
      return timesOverlap(startTime, endTime, slot.startTime, slot.endTime);
    });
    if (hasConflict) {
      throw new Error("Bạn đã có lịch hẹn hoạt động trùng thời gian này");
    }

    const availableSlots = db.slots
      .filter((slot) => {
        if (slot.status !== "available" || slot.date !== preferredDate) return false;
        if (preferredDate === todayStr && slot.startTime < nowTime) return false;
        if (doctorId && slot.doctorId !== doctorId) return false;
        if (!doctorId) {
          const slotDoc = db.doctors.find((item) => item.id === slot.doctorId);
          if (!slotDoc || slotDoc.specializationId !== resolvedSpecId) return false;
        }
        return timesOverlap(startTime, endTime, slot.startTime, slot.endTime);
      })
      .map((slot) => decorateSlot(db, slot))
      .sort(byDateTime);

    if (availableSlots.length > 0) {
      return {
        action: "redirect_to_booking",
        message: "Hiện vẫn còn khung giờ trống phù hợp, vui lòng đặt lịch trực tiếp",
        bookingEndpoint: "/api/appointments",
        availableSlots,
      };
    }

    db.waitingList = db.waitingList || [];
    const duplicate = db.waitingList.some(
      (entry) =>
        entry.patientId === user.patientId &&
        entry.status === "waiting" &&
        (entry.doctorId ?? null) === (doctorId ?? null) &&
        entry.specializationId === resolvedSpecId &&
        entry.preferredDate === preferredDate,
    );
    if (duplicate) {
      throw new Error("Bạn đã đăng ký danh sách chờ cho mục tiêu và ngày khám này");
    }

    const nextId = db.waitingList.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created = {
      id: nextId,
      patientId: user.patientId,
      doctorId,
      doctorName: doctor ? doctor.name : null,
      specializationId: resolvedSpecId,
      specialization: spec.name,
      preferredDate,
      preferredStartTime: startTime,
      preferredEndTime: endTime,
      status: "waiting",
      replaceAppointmentId,
      createdAt: new Date().toISOString(),
    };
    db.waitingList.push(created);
    saveDb(db);
    return {
      ...created,
      message: "Đã đăng ký vào danh sách chờ thành công",
    };
  }

  throw new Error(`Chế độ Demo chưa hỗ trợ endpoint ${method} ${pathname}.`);
}
