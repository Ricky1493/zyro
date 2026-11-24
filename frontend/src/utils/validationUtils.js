import * as yup from 'yup';

// Reusable regex
const phoneRegex = /^[0-9]{10}$/;
const pinCodeRegex = /^[0-9]{6}$/;

export const Schemas = {
  // Mobile Number (10 digits)
  mobile: yup.string()
    .required('Mobile number is required')
    .matches(phoneRegex, 'Mobile number must be exactly 10 digits'),
    
  // Email
  email: yup.string()
    .email('Please enter a valid email address')
    .nullable() // Depending on if it's required
    .transform(value => value === '' ? null : value),
    
  // Password
  password: yup.string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .matches(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .matches(/[a-z]/, 'Password must contain at least one lowercase letter')
    .matches(/[0-9]/, 'Password must contain at least one number'),

  // Name
  name: yup.string()
    .required('Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
    
  // PIN Code
  pinCode: yup.string()
    .matches(pinCodeRegex, 'PIN code must be exactly 6 digits')
    .nullable()
    .transform(value => value === '' ? null : value),
    
  // Numeric
  numericRequired: yup.number()
    .typeError('Must be a valid number')
    .required('This field is required'),

  // Generic Required String
  requiredString: yup.string()
    .required('This field is required'),

  // Date
  dateRequired: yup.date()
    .typeError('Must be a valid date')
    .required('Date is required')
};

/**
 * Validates a state object against a Yup schema synchronously.
 * Returns an object with key-value pairs of field names and error messages.
 * If valid, returns an empty object {}.
 */
export const validateFormState = (state, schema) => {
  try {
    schema.validateSync(state, { abortEarly: false });
    return {};
  } catch (err) {
    if (err.inner) {
      const errors = {};
      err.inner.forEach(e => {
        if (!errors[e.path]) {
          errors[e.path] = e.message;
        }
      });
      return errors;
    }
    return { _general: err.message };
  }
};
