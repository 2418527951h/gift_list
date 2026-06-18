const { CATEGORIES, LEVELS } = require('./constants');

const categoryMap = CATEGORIES.reduce((acc, c) => ((acc[c.value] = c.label), acc), {});
const levelMap = LEVELS.reduce((acc, l) => ((acc[l.value] = l.label), acc), {});

function categoryLabel(v) {
  return categoryMap[v] || '其他';
}

function levelLabel(v) {
  return levelMap[v] || '想要';
}

/**
 * 价格分 -> 显示字符串
 * @param {number} cents 单位：分
 */
function formatPrice(cents) {
  if (cents == null || isNaN(cents)) return '—';
  return '¥' + (cents / 100).toFixed(2);
}

/**
 * 元（用户输入）-> 分（存储）
 */
function yuanToCents(yuan) {
  const n = Number(yuan);
  if (isNaN(n) || n < 0) return 0;
  return Math.round(n * 100);
}

function centsToYuan(cents) {
  if (cents == null) return '';
  return (cents / 100).toFixed(2);
}

module.exports = {
  categoryLabel,
  levelLabel,
  formatPrice,
  yuanToCents,
  centsToYuan,
};
