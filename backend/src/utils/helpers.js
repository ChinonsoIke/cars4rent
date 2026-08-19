function parseJson(value, fallback = []) {
  if (value == null) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function daysBetween(start, end) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
  return Math.max(days, 1);
}

function hoursUntil(date) {
  return (new Date(date).getTime() - Date.now()) / (1000 * 60 * 60);
}

function ageFromDob(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function bookingReference() {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `C4R-${stamp}-${rand}`;
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    dateOfBirth: user.dateOfBirth,
    driversLicenceNumber: user.driversLicenceNumber,
    licenceExpiry: user.licenceExpiry,
    isVerified: user.isVerified,
  };
}

const ADD_ONS = [
  { code: 'GPS', name: 'GPS navigation', dailyRate: 8 },
  { code: 'CHILD_SEAT', name: 'Child seat', dailyRate: 12 },
  { code: 'INSURANCE', name: 'Insurance upgrade', dailyRate: 22 },
];

const ROLES = {
  CUSTOMER: 'CUSTOMER',
  STAFF: 'STAFF',
  FLEET_MANAGER: 'FLEET_MANAGER',
  MANAGER: 'MANAGER',
  ADMIN: 'ADMIN',
};

module.exports = {
  parseJson,
  daysBetween,
  hoursUntil,
  ageFromDob,
  bookingReference,
  publicUser,
  ADD_ONS,
  ROLES,
};
