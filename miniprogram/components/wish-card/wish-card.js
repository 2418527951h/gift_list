const { categoryLabel, levelLabel, formatPrice } = require('../../utils/format');

Component({
  properties: {
    wish: { type: Object, value: {} },
    showOwner: { type: Boolean, value: false },
  },
  data: {
    coverUrl: '',
    priceText: '',
    categoryText: '',
    levelText: '',
  },
  observers: {
    wish(w) {
      if (!w) return;
      this.setData({
        coverUrl: (w.images && w.images[0]) || '',
        priceText: formatPrice(w.price),
        categoryText: categoryLabel(w.category),
        levelText: levelLabel(w.level),
      });
    },
  },
  methods: {
    onTap() {
      this.triggerEvent('tap', { wish: this.data.wish });
    },
  },
});
