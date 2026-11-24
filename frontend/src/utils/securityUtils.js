export const secureStorage = {
  getItem: (key, parse = false) => {
    const val = localStorage.getItem(key);
    if (!val) return null;
    if (parse) {
      try { return JSON.parse(val); } catch (e) { return null; }
    }
    return val;
  },
  setItem: (key, value) => {
    if (typeof value === 'object') {
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      localStorage.setItem(key, value);
    }
  },
  removeItem: (key) => {
    localStorage.removeItem(key);
  },
  clear: () => {
    localStorage.clear();
  }
};

export const validateFileUpload = (file, maxSizeMB = 5, allowedTypes = ['image/jpeg', 'image/png']) => {
  if (!file) return 'No file selected';
  if (!allowedTypes.includes(file.type)) return 'Invalid file type';
  if (file.size > maxSizeMB * 1024 * 1024) return `File size exceeds ${maxSizeMB}MB`;
  return null;
};
