const { drawService } = require('../../utils/cloud');
const { formatPrice } = require('../../utils/format');

Page({
  data: {
    list: [],
    loading: false,
  },

  onLoad() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    drawService
      .history({ page: 1, pageSize: 50 })
      .then((data) => {
        const items = ((data && data.items) || []).map((it) => ({
          ...it,
          priceText: formatPrice(it.wish && it.wish.price),
          createdText: this.formatTime(it.createdAt),
        }));
        this.setData({ list: items });
      })
      .finally(() => this.setData({ loading: false }));
  },

  formatTime(dateLike) {
    if (!dateLike) return '';
    const d = new Date(dateLike);
    const pad = (n) => (n < 10 ? '0' + n : n);
    return `${d.getMonth() + 1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  onTap(e) {
    const { wishid } = e.currentTarget.dataset;
    if (!wishid) return;
    wx.navigateTo({ url: `/pages/wish-detail/wish-detail?id=${wishid}` });
  },
});
