const {
  required,
  parsePositiveInt,
  parseIsoDate,
  parseTimeHHMM,
  formatDateInTimezone,
  formatTimeInTimezone,
} = require("../utils/validate");
const { httpError } = require("../errors");

const DEFAULT_PRIORITY = "normal";
const ACTIVE_APPOINTMENT_STATUSES = ["booked", "confirmed"];

function resolveDefaultRepository(name) {
  return require(`../repositories/${name}`);
}

function toPatientWaitingListDto(entry) {
  return {
    id: entry.id,
    patientId: entry.patientId,
    doctorId: entry.doctorId ?? null,
    doctorName: entry.doctorName ?? null,
    specializationId: entry.specializationId,
    specialization: entry.specialization,
    preferredDate: entry.preferredDate,
    preferredStartTime: entry.preferredStartTime ?? null,
    preferredEndTime: entry.preferredEndTime ?? null,
    status: entry.status,
    replaceAppointmentId: entry.replaceAppointmentId ?? null,
    createdAt: entry.createdAt,
    message: "Đã đăng ký vào danh sách chờ thành công",
  };
}

function createWaitingListService({
  doctorRepository,
  slotRepository,
  appointmentRepository,
  waitingListRepository,
  nowProvider = () => new Date(),
  timeZone = process.env.APP_TIMEZONE || "Asia/Ho_Chi_Minh",
} = {}) {
  const getDoctorRepo = () => doctorRepository || resolveDefaultRepository("doctorRepository");
  const getSlotRepo = () => slotRepository || resolveDefaultRepository("slotRepository");
  const getAppointmentRepo = () =>
    appointmentRepository || resolveDefaultRepository("appointmentRepository");
  const getWaitingListRepo = () =>
    waitingListRepository || resolveDefaultRepository("waitingListRepository");

  async function registerForPatient({
    patientId,
    doctorId,
    specializationId,
    preferredDate,
    preferredStartTime,
    preferredEndTime,
    replaceAppointmentId,
  }) {
    if (!patientId) {
      throw httpError(403, "Tài khoản không gắn hồ sơ bệnh nhân");
    }

    const normalizedDate = parseIsoDate(required(preferredDate, "preferredDate"), "preferredDate");
    const now = nowProvider();
    const today = formatDateInTimezone(now, timeZone);
    const currentTime = formatTimeInTimezone(now, timeZone);
    if (normalizedDate < today) {
      throw httpError(400, "Ngày khám không được nằm trong quá khứ");
    }

    const hasDoctorId = doctorId !== undefined && doctorId !== null && doctorId !== "";
    const hasSpecializationId =
      specializationId !== undefined && specializationId !== null && specializationId !== "";
    if (!hasDoctorId && !hasSpecializationId) {
      throw httpError(400, "Cần chọn bác sĩ hoặc chuyên khoa");
    }

    const parsedDoctorId = hasDoctorId ? parsePositiveInt(doctorId, "doctorId") : null;
    const parsedSpecializationId = hasSpecializationId
      ? parsePositiveInt(specializationId, "specializationId")
      : null;

    const hasStart = preferredStartTime !== undefined && preferredStartTime !== null && preferredStartTime !== "";
    const hasEnd = preferredEndTime !== undefined && preferredEndTime !== null && preferredEndTime !== "";
    let normalizedStartTime = null;
    let normalizedEndTime = null;
    if (hasStart || hasEnd) {
      if (!hasStart || !hasEnd) {
        throw httpError(400, "Cần cung cấp đầy đủ giờ bắt đầu và giờ kết thúc");
      }
      normalizedStartTime = parseTimeHHMM(preferredStartTime, "preferredStartTime");
      normalizedEndTime = parseTimeHHMM(preferredEndTime, "preferredEndTime");
      if (normalizedEndTime <= normalizedStartTime) {
        throw httpError(400, "Giờ kết thúc phải lớn hơn giờ bắt đầu");
      }
      if (normalizedDate === today && normalizedEndTime <= currentTime) {
        throw httpError(400, "Khung giờ khám mong muốn đã trôi qua");
      }
    }

    let resolvedSpecializationId = parsedSpecializationId;
    if (parsedDoctorId) {
      const doctor = await getDoctorRepo().findDoctorById(parsedDoctorId);
      if (!doctor) {
        throw httpError(404, "Không tìm thấy bác sĩ");
      }
      if (parsedSpecializationId && doctor.specializationId !== parsedSpecializationId) {
        throw httpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn");
      }
      resolvedSpecializationId = doctor.specializationId;
    } else {
      const specialization = await getDoctorRepo().findSpecializationById(parsedSpecializationId);
      if (!specialization) {
        throw httpError(404, "Không tìm thấy chuyên khoa");
      }
    }

    let parsedReplaceAppointmentId = null;
    if (
      replaceAppointmentId !== undefined
      && replaceAppointmentId !== null
      && replaceAppointmentId !== ""
    ) {
      parsedReplaceAppointmentId = parsePositiveInt(replaceAppointmentId, "replaceAppointmentId");
      const existingAppointment = await getAppointmentRepo().findDetailedById(parsedReplaceAppointmentId);
      if (!existingAppointment) {
        throw httpError(404, "Không tìm thấy lịch hẹn cần thay thế");
      }
      if (existingAppointment.patientId !== patientId) {
        throw httpError(403, "Không đủ quyền thao tác trên lịch hẹn này");
      }
      if (!ACTIVE_APPOINTMENT_STATUSES.includes(existingAppointment.status)) {
        throw httpError(409, "Lịch hẹn cần thay thế không còn hoạt động");
      }
      if (normalizedDate > existingAppointment.date) {
        throw httpError(400, "Ngày chờ khám phải sớm hơn hoặc cùng ngày với lịch hẹn hiện tại");
      }
      if (
        normalizedDate === existingAppointment.date
        && normalizedStartTime
        && existingAppointment.startTime
        && normalizedStartTime >= existingAppointment.startTime
      ) {
        throw httpError(400, "Khung giờ chờ phải sớm hơn lịch hẹn hiện tại");
      }
    }

    const conflicts = await getAppointmentRepo().findActiveConflictsForPatient({
      patientId,
      date: normalizedDate,
      startTime: normalizedStartTime,
      endTime: normalizedEndTime,
      excludeAppointmentId: parsedReplaceAppointmentId,
    });
    if (conflicts.length > 0) {
      throw httpError(409, "Bạn đã có lịch hẹn hoạt động trùng thời gian này");
    }

    const availableSlots = await getSlotRepo().listAvailableByTarget({
      doctorId: parsedDoctorId,
      specializationId: resolvedSpecializationId,
      date: normalizedDate,
      startTime: normalizedStartTime,
      endTime: normalizedEndTime,
      minStartTime: normalizedDate === today ? currentTime : null,
    });
    if (availableSlots.length > 0) {
      return {
        outcome: "redirect",
        statusCode: 200,
        data: {
          action: "redirect_to_booking",
          message: "Hiện vẫn còn khung giờ trống phù hợp, vui lòng đặt lịch trực tiếp",
          bookingEndpoint: "/api/appointments",
          availableSlots,
        },
      };
    }

    const duplicate = await getWaitingListRepo().findActiveDuplicate({
      patientId,
      doctorId: parsedDoctorId,
      specializationId: resolvedSpecializationId,
      preferredDate: normalizedDate,
    });
    if (duplicate) {
      throw httpError(409, "Bạn đã đăng ký danh sách chờ cho mục tiêu và ngày khám này");
    }

    try {
      const created = await getWaitingListRepo().createEntry({
        patientId,
        doctorId: parsedDoctorId,
        specializationId: resolvedSpecializationId,
        preferredDate: normalizedDate,
        preferredStartTime: normalizedStartTime,
        preferredEndTime: normalizedEndTime,
        priority: DEFAULT_PRIORITY,
        replaceAppointmentId: parsedReplaceAppointmentId,
      });
      return {
        outcome: "created",
        statusCode: 201,
        data: toPatientWaitingListDto(created),
      };
    } catch (error) {
      if (error && error.statusCode) {
        throw error;
      }
      if (error && error.code === "23505") {
        throw httpError(409, "Bạn đã đăng ký danh sách chờ cho mục tiêu và ngày khám này");
      }
      if (error && error.code === "23503") {
        throw httpError(409, "Dữ liệu tham chiếu không còn hợp lệ, vui lòng thử lại");
      }
      throw httpError(500, "Không thể xử lý yêu cầu đăng ký danh sách chờ, vui lòng thử lại");
    }
  }

  return { registerForPatient };
}

const waitingListService = createWaitingListService();

module.exports = {
  createWaitingListService,
  toPatientWaitingListDto,
  registerForPatient: waitingListService.registerForPatient,
};
