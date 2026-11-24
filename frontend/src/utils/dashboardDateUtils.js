/**
 * Shared utility for dynamic dashboard date filtering and time bucketing.
 */

export const getDateRange = (filter = 'month') => {
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (filter === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  } else if (filter === 'week') {
    const day = now.getDay() || 7; // Sunday = 7
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  } else if (filter === 'year') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  } else {
    // 'month'
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  return {
    fromDate: start.toISOString(),
    toDate: end.toISOString(),
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    start,
    end,
  };
};

/**
 * Filter an array of items by checking if item's date property falls between [start, end].
 */
export const filterItemsByRange = (items = [], dateKey = 'createdAt', range) => {
  if (!Array.isArray(items)) return [];
  if (!range || !range.start || !range.end) return items;

  const startMs = range.start.getTime();
  const endMs = range.end.getTime();

  return items.filter(item => {
    if (!item) return false;
    let rawDate = null;
    if (typeof dateKey === 'function') {
      rawDate = dateKey(item);
    } else {
      rawDate = item[dateKey] || item.createdAt || item.createdDate || item.orderDate || item.date || item.createdAtUtc || item.CreatedAt;
    }
    if (!rawDate) return false;
    const itemDate = rawDate instanceof Date ? rawDate : new Date(rawDate);
    const itemMs = itemDate.getTime();
    if (isNaN(itemMs)) return false;
    return itemMs >= startMs && itemMs <= endMs;
  });
};

/**
 * Generate time-bucketed trend slots based on dateFilter.
 */
export const generateTimeBuckets = (filter = 'month', items = [], dateGetter, valueGetter) => {
  const range = getDateRange(filter);
  const safeItems = filterItemsByRange(Array.isArray(items) ? items : [], dateGetter, range);

  const getDate = (item) => {
    if (!item) return null;
    let raw = null;
    if (typeof dateGetter === 'function') {
      raw = dateGetter(item);
    } else {
      raw = item[dateGetter || 'createdAt'] || item.createdDate || item.orderDate || item.date || item.createdAtUtc;
    }
    if (!raw) return null;
    const d = raw instanceof Date ? raw : new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  };

  const getValue = (item) => {
    if (!item) return 0;
    if (typeof valueGetter === 'function') {
      const v = valueGetter(item);
      return isNaN(Number(v)) ? 0 : Number(v);
    }
    if (!valueGetter) return 1;
    const v = item[valueGetter];
    return isNaN(Number(v)) ? 0 : Number(v);
  };

  if (filter === 'today') {
    const slots = [
      { name: '08:00', startH: 0, endH: 8, value: 0, count: 0 },
      { name: '11:00', startH: 8, endH: 11, value: 0, count: 0 },
      { name: '14:00', startH: 11, endH: 14, value: 0, count: 0 },
      { name: '17:00', startH: 14, endH: 17, value: 0, count: 0 },
      { name: '20:00', startH: 17, endH: 20, value: 0, count: 0 },
      { name: '23:59', startH: 20, endH: 24, value: 0, count: 0 },
    ];
    safeItems.forEach(item => {
      const d = getDate(item);
      if (!d) return;
      const h = d.getHours();
      const val = getValue(item);
      const slot = slots.find(s => h >= s.startH && h < s.endH) || slots[slots.length - 1];
      slot.value += val;
      slot.count += 1;
    });
    return slots.map(s => ({ name: s.name, label: s.name, value: s.value, count: s.count }));
  }

  if (filter === 'week') {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const map = {};
    const countMap = {};
    days.forEach(d => { map[d] = 0; countMap[d] = 0; });

    safeItems.forEach(item => {
      const d = getDate(item);
      if (!d) return;
      const dayIdx = d.getDay();
      const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayIdx];
      const val = getValue(item);
      if (map[dayName] !== undefined) {
        map[dayName] += val;
        countMap[dayName] += 1;
      }
    });
    return days.map(d => ({ name: d, label: d, value: map[d], count: countMap[d] }));
  }

  if (filter === 'year') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map = {};
    const countMap = {};
    months.forEach(m => { map[m] = 0; countMap[m] = 0; });

    safeItems.forEach(item => {
      const d = getDate(item);
      if (!d) return;
      const mName = months[d.getMonth()];
      const val = getValue(item);
      map[mName] += val;
      countMap[mName] += 1;
    });
    return months.map(m => ({ name: m, label: m, value: map[m], count: countMap[m] }));
  }

  // Default: 'month' -> 4 weeks
  const weeks = [
    { name: 'Week 1', label: 'Week 1', startD: 1, endD: 7, value: 0, count: 0 },
    { name: 'Week 2', label: 'Week 2', startD: 8, endD: 14, value: 0, count: 0 },
    { name: 'Week 3', label: 'Week 3', startD: 15, endD: 21, value: 0, count: 0 },
    { name: 'Week 4', label: 'Week 4', startD: 22, endD: 31, value: 0, count: 0 },
  ];

  safeItems.forEach(item => {
    const d = getDate(item);
    if (!d) return;
    const dom = d.getDate();
    const val = getValue(item);
    const w = weeks.find(slot => dom >= slot.startD && dom <= slot.endD) || weeks[weeks.length - 1];
    w.value += val;
    w.count += 1;
  });

  return weeks.map(w => ({ name: w.name, label: w.label, value: w.value, count: w.count }));
};
