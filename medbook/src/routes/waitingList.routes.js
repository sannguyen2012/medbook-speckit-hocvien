const express = require("express");
const waitingListService = require("../services/waitingListService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();

router.post("/waiting-list", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const result = await waitingListService.registerForPatient({
      patientId: req.user.patientId,
      doctorId: body.doctorId,
      specializationId: body.specializationId,
      preferredDate: body.preferredDate,
      preferredStartTime: body.preferredStartTime,
      preferredEndTime: body.preferredEndTime,
      replaceAppointmentId: body.replaceAppointmentId,
    });
    res.status(result.statusCode).json({ data: result.data });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
