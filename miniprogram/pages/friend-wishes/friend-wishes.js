const { wishService } = require('../../utils/cloud');

Page({
  data: {
    userId: '',
    list: [],
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
  },

  onLoad(options) {
    this.setData({ userId: options.userId });
    if (options.nickname) {
      wx.setNavigationBarTitle({ title: decodeURIComponent(options.nickname) + ' 的清单' });
    }
    this.refresh();
  },

  refresh() {
    this.setData({ page: 1, hasMore: true, list: [] });
    return this.loadMore();
  },

  loadMore() {
    if (this.data.loading) return Promise.resolve();
    this.setData({ loading: true });
    return wishService
      .list({
        ownerId: this.data.userId,
        page: this.data.page,
        pageSize: this.data.pageSize,
      })
      .then((data) => {
        const items = (data && data.items) || [];
        this.setData({
          list: this.data.page === 1 ? items : this.data.list.concat(items),
          page: this.data.page + 1,
          hasMore: items.length >= this.data.pageSize,
        });
      })
      .finally(() => this.setData({ loading: false }));
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) this.loadMore();
  },

  onCardTap(e) {
    const { wish } = e.detail;
    wx.navigateTo({ url: `/pages/wish-detail/wish-detail?id=${wish._id}` });
  },

  onDraw() {
    wx.switchTab({
      url: '/pages/draw/draw',
      success: () => {
        const pages = getCurrentPages();
        const drawPage = pages[pages.length - 1];
        if (drawPage && drawPage.setTargetUser) {
          drawPage.setTargetUser(this.data.userId);
        }
      },
    });
  },
});
