import { useState } from 'react';
import FormField from './ui/FormField';
import { Spinner } from './ui/States';
import { fieldErrors, validateAddress } from '../utils/validators';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', isDefault: false };

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Chandigarh', 'Andaman and Nicobar Islands',
  'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
];

// Create/edit address form. `onSubmit(values)` should call the API and may throw { message, details }.
export default function AddressForm({ initial, onSubmit, onCancel, submitLabel = 'Save address' }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateAddress(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setServerError('');
    try {
      const { fullName, phone, line1, line2, city, state, postalCode, isDefault } = form;
      await onSubmit({ fullName: fullName.trim(), phone: phone.trim(), line1: line1.trim(), line2: line2.trim(), city: city.trim(), state, postalCode: postalCode.trim(), isDefault });
    } catch (err) {
      setServerError(err.message);
      setErrors(fieldErrors(err.details));
    } finally {
      setSaving(false);
    }
  };

  const input = (field, props = {}) => (
    <input id={`addr-${field}`} className={`input ${errors[field] ? 'input-error' : ''}`} value={form[field]} onChange={set(field)} {...props} />
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {serverError && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{serverError}</div>}
      <FormField label="Full name" htmlFor="addr-fullName" error={errors.fullName} required>
        {input('fullName', { maxLength: 60, autoComplete: 'name' })}
      </FormField>
      <FormField label="Mobile number" htmlFor="addr-phone" error={errors.phone} required>
        {input('phone', { inputMode: 'numeric', maxLength: 10, placeholder: '10-digit mobile', autoComplete: 'tel-national' })}
      </FormField>
      <FormField label="Address line 1" htmlFor="addr-line1" error={errors.line1} className="sm:col-span-2" required>
        {input('line1', { maxLength: 120, placeholder: 'House no., building, street', autoComplete: 'address-line1' })}
      </FormField>
      <FormField label="Address line 2" htmlFor="addr-line2" error={errors.line2} className="sm:col-span-2">
        {input('line2', { maxLength: 120, placeholder: 'Area, landmark (optional)', autoComplete: 'address-line2' })}
      </FormField>
      <FormField label="City" htmlFor="addr-city" error={errors.city} required>
        {input('city', { maxLength: 60, autoComplete: 'address-level2' })}
      </FormField>
      <FormField label="State" htmlFor="addr-state" error={errors.state} required>
        <select id="addr-state" className={`input ${errors.state ? 'input-error' : ''}`} value={form.state} onChange={set('state')}>
          <option value="">Select state</option>
          {STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </FormField>
      <FormField label="PIN code" htmlFor="addr-postalCode" error={errors.postalCode} required>
        {input('postalCode', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
      </FormField>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" className="accent-brand-600" checked={form.isDefault} onChange={set('isDefault')} />
        Make this my default address
      </label>
      <div className="flex justify-end gap-3 sm:col-span-2">
        {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>}
        <button className="btn btn-primary" disabled={saving}>{saving && <Spinner size={16} />} {submitLabel}</button>
      </div>
    </form>
  );
}
