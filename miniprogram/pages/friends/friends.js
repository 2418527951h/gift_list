const { relationService } = require('../../utils/cloud');

Page({
  data: {
    friends: [],
    pending: [], // 待我处理的请求
    inputCode: '',
  },

  onShow() {
    this.refresh();
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh());
  },

  refresh() {
    return Promise.all([
      relationService.list().then((data) => this.setData({ friends: (data && data.items) || [] })),
      relationService.pendingList().then((data) => this.setData({ pending: (data && data.items) || [] })),
    ]);
  },

  onCodeInput(e) {
    this.setData({ inputCode: e.detail.value.toUpperCase() });
  },

  onSubmitCode() {
    const code = this.data.inputCode.trim();
    if (!code) {
      wx.showToast({ title: '请输入邀请码', icon: 'none' });
      return;
    }
    relationService.requestByCode(code).then(() => {
      wx.showToast({ title: '已发送请求', icon: 'success' });
      this.setData({ inputCode: '' });
      this.refresh();
    });
  },

  onAccept(e) {
    const { id } = e.currentTarget.dataset;
    relationService.accept(id).then(() => {
      wx.showToast({ title: '已添加', icon: 'success' });
      this.refresh();
    });
  },

  onReject(e) {
    const { id } = e.currentTarget.dataset;
    relationService.reject(id).then(() => {
      wx.showToast({ title: '已拒绝' });
      this.refresh();
    });
  },

  onViewWishes(e) {
    const { friend } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/friend-wishes/friend-wishes?userId=${friend.userId}&nickname=${encodeURIComponent(friend.nickname || '好友')}`,
    });
  },

  onUnbind(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '解除好友关系？',
      content: '解除后将无法再查看对方的清单',
      success: (res) => {
        if (!res.confirm) return;
        relationService.unbind(id).then(() => {
          wx.showToast({ title: '已解除' });
          this.refresh();
        });
      },
    });
  },
});
