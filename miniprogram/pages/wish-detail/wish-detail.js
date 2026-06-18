const { wishService } = require('../../utils/cloud');
const { categoryLabel, levelLabel, formatPrice } = require('../../utils/format');

Page({
  data: {
    wish: null,
    canEdit: false,
    priceText: '',
    categoryText: '',
    levelText: '',
  },

  onLoad(options) {
    this.wishId = options.id;
    this.loadDetail();
  },

  onShow() {
    if (this.wishId && this.data.wish) {
      this.loadDetail();
    }
  },

  loadDetail() {
    wx.showLoading({ title: '加载中', mask: true });
    wishService
      .detail(this.wishId)
      .then((data) => {
        const w = (data && data.wish) || {};
        this.setData({
          wish: w,
          canEdit: !!data.canEdit,
          priceText: formatPrice(w.price),
          categoryText: categoryLabel(w.category),
          levelText: levelLabel(w.level),
        });
      })
      .finally(() => wx.hideLoading());
  },

  onPreviewImage(e) {
    const { url } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: this.data.wish.images || [],
    });
  },

  onCopyLink() {
    if (!this.data.wish.sourceUrl) return;
    wx.setClipboardData({
      data: this.data.wish.sourceUrl,
      success: () => wx.showToast({ title: '已复制，去 App 粘贴打开' }),
    });
  },

  onEdit() {
    wx.navigateTo({
      url: `/pages/wish-edit/wish-edit?id=${this.wishId}`,
    });
  },

  onTogglePurchased() {
    const next = this.data.wish.status === 'purchased' ? 'wanted' : 'purchased';
    wishService.update(this.wishId, { status: next }).then(() => {
      wx.showToast({ title: next === 'purchased' ? '已标记为购入' : '已恢复' });
      this.loadDetail();
    });
  },
});
