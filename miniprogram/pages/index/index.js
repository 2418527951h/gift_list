const app = getApp();
const { wishService } = require('../../utils/cloud');

Page({
  data: {
    list: [],
    loading: false,
    page: 1,
    pageSize: 20,
    hasMore: true,
  },

  onShow() {
    // 进入页面时刷新
    this.refresh();
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMore();
    }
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
        ownerId: 'me',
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

  onCardTap(e) {
    const { wish } = e.detail;
    wx.navigateTo({
      url: `/pages/wish-detail/wish-detail?id=${wish._id}`,
    });
  },

  onAdd() {
    wx.navigateTo({ url: '/pages/wish-edit/wish-edit' });
  },
});
