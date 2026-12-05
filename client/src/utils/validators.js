// Client-side validation. The server validates everything again; these just give instant feedback.
export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v).trim());
export const isPhone = (v) => /^[6-9]\d{9}$/.test(String(v).trim());
export const isPin = (v) => /^\d{6}$/.test(String(v).trim());
export const isUrl = (v) => {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

export const passwordError = (v) => {
  if (!v) return 'Password is required';
  if (v.length < 6 || v.length > 64) return 'Password must be 6–64 characters';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Use at least one letter and one number';
  return '';
};

export function validateAddress(a) {
  const e = {};
  if (!a.fullName?.trim() || a.fullName.trim().length < 2) e.fullName = 'Full name is required';
  if (!isPhone(a.phone || '')) e.phone = 'Enter a valid 10-digit mobile number';
  if (!a.line1?.trim() || a.line1.trim().length < 3) e.line1 = 'Address line 1 is required';
  if (!a.city?.trim()) e.city = 'City is required';
  if (!a.state?.trim()) e.state = 'State is required';
  if (!isPin(a.postalCode || '')) e.postalCode = 'PIN code must be 6 digits';
  return e;
}

// Maps server-side field errors ({ field, message }[]) into an object for forms.
export const fieldErrors = (details = []) => Object.fromEntries(details.map((d) => [d.field, d.message]));
