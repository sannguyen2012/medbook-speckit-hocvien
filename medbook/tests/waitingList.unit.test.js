const test = require("node:test");
const assert = require("node:assert/strict");
const { createWaitingListService } = require("../src/services/waitingListService");

const FIXED_NOW = () => new Date("2026-12-02T09:00:00+07:00");

function buildMocks(overrides = {}) {
  const createdPayloads = [];

  const doctorRepository = {
    async findDoctorById(id) {
      if (id === 1) {
        return {
          id: 1,
          name: "BS. Nguyễn Minh Khoa",
          title: "BS CKII",
          room: "P.201",
          specializationId: 10,
          specialization: "Nội tổng quát",
        };
      }
      return null;
    },
    async findSpecializationById(id) {
      if (id === 10) {
        return { id: 10, name: "Nội tổng quát" };
      }
      return null;
    },
    ...(overrides.doctorRepository || {}),
  };

  const slotRepository = {
    async listAvailableByTarget() {
      return [];
    },
    ...(overrides.slotRepository || {}),
  };

  const appointmentRepository = {
    async findDetailedById() {
      return null;
    },
    async findActiveConflictsForPatient() {
      return [];
    },
    ...(overrides.appointmentRepository || {}),
  };

  const waitingListRepository = {
    async findActiveDuplicate() {
      return null;
    },
    async createEntry(payload) {
      createdPayloads.push(payload);
      return {
        id: 101,
        patientId: payload.patientId,
        doctorId: payload.doctorId,
        doctorName: payload.doctorId === 1 ? "BS. Nguyễn Minh Khoa" : null,
        specializationId: payload.specializationId,
        specialization: "Nội tổng quát",
        preferredDate: payload.preferredDate,
        preferredStartTime: payload.preferredStartTime,
        preferredEndTime: payload.preferredEndTime,
        priority: payload.priority,
        status: "waiting",
        declineCount: 0,
        replaceAppointmentId: payload.replaceAppointmentId,
        createdAt: "2026-12-02 09:00",
      };
    },
    ...(overrides.waitingListRepository || {}),
  };

  const service = createWaitingListService({
    doctorRepository,
    slotRepository,
    appointmentRepository,
    waitingListRepository,
    nowProvider: overrides.nowProvider || FIXED_NOW,
    timeZone: "Asia/Ho_Chi_Minh",
  });

  return { service, createdPayloads };
}

test("TC-01 [AC-01.1, Q1, Q10] Đăng ký chờ theo bác sĩ khi hết slot trống trả 201 và ẩn priority", async () => {
  const { service, createdPayloads } = buildMocks();

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-10",
  });

  assert.equal(result.statusCode, 201);
  assert.equal(result.outcome, "created");
  assert.equal(result.data.status, "waiting");
  assert.equal(result.data.doctorId, 1);
  assert.equal(result.data.specializationId, 10);
  assert.equal(result.data.preferredDate, "2026-12-10");
  assert.equal(createdPayloads.length, 1);
  assert.equal(createdPayloads[0].priority, "normal");
  assert.equal("priority" in result.data, false);
  assert.equal("declineCount" in result.data, false);
});

test("TC-02 [AC-01.1, OQ-T1-01] Đăng ký chờ chỉ theo chuyên khoa (doctorId = null) trả 201", async () => {
  const { service, createdPayloads } = buildMocks();

  const result = await service.registerForPatient({
    patientId: 2,
    specializationId: 10,
    preferredDate: "2026-12-10",
  });

  assert.equal(result.statusCode, 201);
  assert.equal(result.data.doctorId, null);
  assert.equal(result.data.specializationId, 10);
  assert.equal(createdPayloads[0].doctorId, null);
});

test("TC-03 [AC-01.2, BR#7] Còn slot available -> không tạo bản ghi chờ, trả 200 điều hướng đặt lịch", async () => {
  const availableSlots = [
    { id: 5, doctorId: 1, date: "2026-12-10", startTime: "09:00", endTime: "09:30", status: "available" },
  ];
  const { service, createdPayloads } = buildMocks({
    slotRepository: {
      async listAvailableByTarget() {
        return availableSlots;
      },
    },
  });

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-10",
  });

  assert.equal(result.statusCode, 200);
  assert.equal(result.outcome, "redirect");
  assert.equal(result.data.action, "redirect_to_booking");
  assert.equal(result.data.bookingEndpoint, "/api/appointments");
  assert.deepEqual(result.data.availableSlots, availableSlots);
  assert.equal(createdPayloads.length, 0);
});

test("TC-04 [AC-01.3] Từ chối 400 khi ngày khám nằm trong quá khứ", async () => {
  const { service, createdPayloads } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-01",
      }),
    (err) => err.statusCode === 400 && /quá khứ/.test(err.message),
  );
  assert.equal(createdPayloads.length, 0);
});

test("TC-05 [AC-01.3, HT-GAP-05] Từ chối 400 khi ngày sai định dạng hoặc không tồn tại theo dương lịch", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-02-31",
      }),
    (err) => err.statusCode === 400 && /không phải ngày hợp lệ/.test(err.message),
  );

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "abc",
      }),
    (err) => err.statusCode === 400 && /YYYY-MM-DD/.test(err.message),
  );
});

test("TC-06 [AC-01.3] Từ chối 400 khi thiếu cả doctorId và specializationId", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 400 && /bác sĩ hoặc chuyên khoa/.test(err.message),
  );
});

test("TC-07 [AC-01.3, HT-GAP-11] Từ chối 400 khi doctorId không phải số nguyên dương", async () => {
  const { service } = buildMocks();

  for (const invalidId of ["1abc", 0, -2, 1.5]) {
    await assert.rejects(
      () =>
        service.registerForPatient({
          patientId: 1,
          doctorId: invalidId,
          preferredDate: "2026-12-10",
        }),
      (err) => err.statusCode === 400 && /doctorId không hợp lệ/.test(err.message),
    );
  }
});

test("TC-08 [AC-01.3, BR#1] Từ chối 400 khi bác sĩ không thuộc chuyên khoa đã chọn", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        specializationId: 99,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 400 && /không thuộc chuyên khoa/.test(err.message),
  );
});

test("TC-09 [AC-01.3] Trả 404 khi bác sĩ hoặc chuyên khoa không tồn tại", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 999,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 404 && /Không tìm thấy bác sĩ/.test(err.message),
  );

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        specializationId: 999,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 404 && /Không tìm thấy chuyên khoa/.test(err.message),
  );
});

test("TC-10 [AC-01.3] Từ chối 400 khi khung giờ tùy chọn không đầy đủ hoặc giờ kết thúc <= giờ bắt đầu", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        preferredStartTime: "09:00",
      }),
    (err) => err.statusCode === 400 && /đầy đủ giờ bắt đầu và giờ kết thúc/.test(err.message),
  );

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        preferredStartTime: "10:00",
        preferredEndTime: "09:00",
      }),
    (err) => err.statusCode === 400 && /Giờ kết thúc phải lớn hơn giờ bắt đầu/.test(err.message),
  );
});

test("TC-11 [AC-01.3] Trả 409 khi đã có bản ghi danh sách chờ đang hoạt động cho cùng mục tiêu và ngày", async () => {
  const { service, createdPayloads } = buildMocks({
    waitingListRepository: {
      async findActiveDuplicate() {
        return { id: 55, status: "waiting" };
      },
    },
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 409 && /đã đăng ký danh sách chờ/.test(err.message),
  );
  assert.equal(createdPayloads.length, 0);
});

test("TC-12 [AC-01.3, Nguyên tắc V] Bắt lỗi trùng đồng thời PostgreSQL 23505 và ánh xạ sạch sang 409", async () => {
  const { service } = buildMocks({
    waitingListRepository: {
      async createEntry() {
        const pgErr = new Error("duplicate key value violates unique constraint");
        pgErr.code = "23505";
        throw pgErr;
      },
    },
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) =>
      err.statusCode === 409
      && /đã đăng ký danh sách chờ/.test(err.message)
      && !/constraint/i.test(err.message),
  );
});

test("TC-13 [AC-01.4, BR#2] Trả 409 khi bệnh nhân đã có lịch hoạt động trùng thời gian", async () => {
  const { service, createdPayloads } = buildMocks({
    appointmentRepository: {
      async findActiveConflictsForPatient() {
        return [{ id: 88, status: "confirmed", date: "2026-12-10", startTime: "08:30", endTime: "09:00" }];
      },
    },
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        preferredStartTime: "08:00",
        preferredEndTime: "09:30",
      }),
    (err) => err.statusCode === 409 && /trùng thời gian/.test(err.message),
  );
  assert.equal(createdPayloads.length, 0);
});

test("TC-14 [AC-01.4, Q9] Chờ slot sớm hơn lịch hiện tại gắn replaceAppointmentId hợp lệ trả 201", async () => {
  let capturedExcludeId = null;
  const { service, createdPayloads } = buildMocks({
    appointmentRepository: {
      async findDetailedById(id) {
        if (id === 42) {
          return {
            id: 42,
            patientId: 1,
            status: "booked",
            date: "2026-12-15",
            startTime: "14:00",
            endTime: "14:30",
          };
        }
        return null;
      },
      async findActiveConflictsForPatient(args) {
        capturedExcludeId = args.excludeAppointmentId;
        return [];
      },
    },
  });

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-10",
    replaceAppointmentId: 42,
  });

  assert.equal(result.statusCode, 201);
  assert.equal(result.data.replaceAppointmentId, 42);
  assert.equal(createdPayloads[0].replaceAppointmentId, 42);
  assert.equal(capturedExcludeId, 42);
});

test("TC-15 [AC-01.4, BR#9, R-SEC-01] Từ chối 403 khi replaceAppointmentId thuộc bệnh nhân khác", async () => {
  const { service, createdPayloads } = buildMocks({
    appointmentRepository: {
      async findDetailedById() {
        return {
          id: 42,
          patientId: 99,
          status: "booked",
          date: "2026-12-15",
          startTime: "14:00",
        };
      },
    },
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        replaceAppointmentId: 42,
      }),
    (err) => err.statusCode === 403 && /Không đủ quyền/.test(err.message),
  );
  assert.equal(createdPayloads.length, 0);
});

test("TC-16 [AC-01.4, Q9] Từ chối khi replaceAppointmentId đã cancelled (409) hoặc ngày chờ muộn hơn lịch cũ (400)", async () => {
  const { service } = buildMocks({
    appointmentRepository: {
      async findDetailedById(id) {
        if (id === 50) {
          return { id: 50, patientId: 1, status: "cancelled", date: "2026-12-15", startTime: "14:00" };
        }
        if (id === 51) {
          return { id: 51, patientId: 1, status: "confirmed", date: "2026-12-08", startTime: "14:00" };
        }
        return null;
      },
    },
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        replaceAppointmentId: 50,
      }),
    (err) => err.statusCode === 409 && /không còn hoạt động/.test(err.message),
  );

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
        replaceAppointmentId: 51,
      }),
    (err) => err.statusCode === 400 && /sớm hơn/.test(err.message),
  );
});

test("TC-17 [Q10, R-SEC-02] Không cho phép bệnh nhân tự leo thang priority qua payload", async () => {
  const { service, createdPayloads } = buildMocks();

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-10",
    priority: "high",
  });

  assert.equal(result.statusCode, 201);
  assert.equal(createdPayloads[0].priority, "normal");
  assert.equal("priority" in result.data, false);
});

test("TC-18 [BR#9] Từ chối 403 nếu tài khoản không gắn patientId", async () => {
  const { service } = buildMocks();

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: null,
        doctorId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 403,
  );
});

test("TC-19 [CR-01, AC-01.3] Từ chối 400 nếu đăng ký trong ngày hôm nay nhưng khung giờ đã trôi qua", async () => {
  const { service, createdPayloads } = buildMocks({
    nowProvider: () => new Date("2026-12-02T14:00:00+07:00"),
  });

  await assert.rejects(
    () =>
      service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-02",
        preferredStartTime: "08:00",
        preferredEndTime: "09:00",
      }),
    (err) => err.statusCode === 400 && /đã trôi qua/.test(err.message),
  );
  assert.equal(createdPayloads.length, 0);
});

test("TC-20 [CR-02, HT-GAP-06] Bắt lỗi PG 23503 (FK) sang 409 và lỗi DB lạ sang 500 an toàn không lộ SQL", async () => {
  const fkCase = buildMocks({
    waitingListRepository: {
      async createEntry() {
        const pgErr = new Error("insert or update on table waiting_list_entries violates foreign key constraint");
        pgErr.code = "23503";
        throw pgErr;
      },
    },
  });

  await assert.rejects(
    () =>
      fkCase.service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) => err.statusCode === 409 && !/waiting_list_entries|constraint/i.test(err.message),
  );

  const unexpectedCase = buildMocks({
    waitingListRepository: {
      async createEntry() {
        throw new Error("relation waiting_list_entries does not exist");
      },
    },
  });

  await assert.rejects(
    () =>
      unexpectedCase.service.registerForPatient({
        patientId: 1,
        doctorId: 1,
        preferredDate: "2026-12-10",
      }),
    (err) =>
      err.statusCode === 500
      && /Không thể xử lý/.test(err.message)
      && !/relation|waiting_list_entries/i.test(err.message),
  );
});

test("TC-21 [CR-03, AC-01.2] Khi đăng ký trong ngày hôm nay, chỉ kiểm tra slot trống sau giờ hiện tại (minStartTime)", async () => {
  let capturedArgs = null;
  const { service } = buildMocks({
    nowProvider: () => new Date("2026-12-02T14:15:00+07:00"),
    slotRepository: {
      async listAvailableByTarget(args) {
        capturedArgs = args;
        return [];
      },
    },
  });

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-02",
  });

  assert.equal(result.statusCode, 201);
  assert.equal(capturedArgs.minStartTime, "14:15");
});

test("TC-22 [CR-03] Khi đăng ký cho ngày tương lai, không áp đặt minStartTime", async () => {
  let capturedArgs = null;
  const { service } = buildMocks({
    nowProvider: () => new Date("2026-12-02T14:15:00+07:00"),
    slotRepository: {
      async listAvailableByTarget(args) {
        capturedArgs = args;
        return [];
      },
    },
  });

  const result = await service.registerForPatient({
    patientId: 1,
    doctorId: 1,
    preferredDate: "2026-12-10",
  });

  assert.equal(result.statusCode, 201);
  assert.equal(capturedArgs.minStartTime, null);
});
