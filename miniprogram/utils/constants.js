// 分类预设
const CATEGORIES = [
  { value: 'digital', label: '数码' },
  { value: 'beauty', label: '美妆' },
  { value: 'clothing', label: '服饰' },
  { value: 'book', label: '书籍' },
  { value: 'food', label: '零食' },
  { value: 'home', label: '家居' },
  { value: 'sport', label: '运动' },
  { value: 'toy', label: '玩具' },
  { value: 'other', label: '其他' },
];

// 心愿等级
const LEVELS = [
  { value: 1, label: '想要' },
  { value: 2, label: '很想要' },
  { value: 3, label: '必入' },
];

// 可见性
const VISIBILITIES = [
  { value: 'private', label: '仅自己' },
  { value: 'friends', label: '仅好友可见（默认）' },
  { value: 'public', label: '所有人可见' },
];

// 价格区间预设（单位：元）
const PRICE_RANGES = [
  { label: '不限', min: null, max: null },
  { label: '0-100', min: 0, max: 100 },
  { label: '100-500', min: 100, max: 500 },
  { label: '500-1000', min: 500, max: 1000 },
  { label: '1000-3000', min: 1000, max: 3000 },
  { label: '3000+', min: 3000, max: null },
];

module.exports = {
  CATEGORIES,
  LEVELS,
  VISIBILITIES,
  PRICE_RANGES,
};
