const { httpError } = require("../errors");

function toInt(value, fallback = null) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : fallback;
}

function required(value, name) {
  if (value === undefined || value === null || value === "") {
    throw httpError(400, `Thiếu ${name}`);
  }
  return value;
}

function parsePositiveInt(value, fieldName) {
  if (typeof value === "number") {
    if (Number.isInteger(value) && value > 0) return value;
    throw httpError(400, `${fieldName} không hợp lệ`);
  }
  if (typeof value === "string" && /^[1-9]\d*$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
  }
  throw httpError(400, `${fieldName} không hợp lệ`);
}

function parseIsoDate(value, fieldName) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw httpError(400, `${fieldName} phải đúng định dạng YYYY-MM-DD`);
  }
  const normalized = value.trim();
  const [year, month, day] = normalized.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year
    || check.getUTCMonth() !== month - 1
    || check.getUTCDate() !== day
  ) {
    throw httpError(400, `${fieldName} không phải ngày hợp lệ`);
  }
  return normalized;
}

function parseTimeHHMM(value, fieldName) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())) {
    throw httpError(400, `${fieldName} phải đúng định dạng HH:MM`);
  }
  return value.trim();
}

function formatDateInTimezone(date = new Date(), timeZone = process.env.APP_TIMEZONE || "Asia/Ho_Chi_Minh") {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  } catch (_error) {
    return date.toISOString().slice(0, 10);
  }
}

function formatTimeInTimezone(date = new Date(), timeZone = process.env.APP_TIMEZONE || "Asia/Ho_Chi_Minh") {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === "hour")?.value || "00";
    const minute = parts.find((p) => p.type === "minute")?.value || "00";
    const normalizedHour = hour === "24" ? "00" : hour;
    return `${normalizedHour}:${minute}`;
  } catch (_error) {
    return date.toISOString().slice(11, 16);
  }
}

module.exports = {
  toInt,
  required,
  parsePositiveInt,
  parseIsoDate,
  parseTimeHHMM,
  formatDateInTimezone,
  formatTimeInTimezone,
};
