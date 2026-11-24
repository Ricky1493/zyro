export const validateField = (name, value, required = false, type = 'text') => {
  if (required && (!value || String(value).trim() === '')) {
    return 'This field is required';
  }
  if (value) {
    if (type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return 'Invalid email format';
    } else if (type === 'phone' || type === 'mobile') {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(value)) return 'Must be 10 digits';
    } else if (type === 'pinCode') {
      const pinRegex = /^[0-9]{6}$/;
      if (!pinRegex.test(value)) return 'Must be 6 digits';
    }
  }
  return '';
};

export const validateFile = (file, maxSizeMB = 5, allowedTypes = ['image/jpeg', 'image/png']) => {
  if (!file) return 'No file selected';
  if (allowedTypes && !allowedTypes.includes(file.type)) return 'Invalid file type';
  if (maxSizeMB && file.size > maxSizeMB * 1024 * 1024) return `File size exceeds ${maxSizeMB}MB`;
  return '';
};
