const normalizeString = (value) => String(value || "").trim();

const normalizeNullableString = (value) => {
  const normalized = normalizeString(value);
  return normalized ? normalized : null;
};

const parsePositiveInt = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const parseNonNegativeInt = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
};

const parseOptionalInt = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) ? parsed : null;
};

const parseDateTimeValue = (value) => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseDateValue = (value) => {
  const normalized = normalizeString(value);

  if (!normalized) {
    return null;
  }

  // The database driver stores the UTC day, so the day has to be read as UTC too.
  const parsed = new Date(`${normalized}T00:00:00Z`);
  const isRealDay = !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(normalized);
  return isRealDay ? parsed : null;
};

const isAllowedValue = (value, allowedValues) => allowedValues.includes(value);

module.exports = {
  normalizeString,
  normalizeNullableString,
  parsePositiveInt,
  parseNonNegativeInt,
  parseOptionalInt,
  parseDateTimeValue,
  parseDateValue,
  isAllowedValue,
};
