const { relationService } = require('../../utils/cloud');

Page({
  data: {
    fromUserId: '',
    submitting: false,
  },

  onLoad(options) {
    this.setData({ fromUserId: options.fromUserId || '' });
  },

  onAccept() {
    if (!this.data.fromUserId) {
      wx.showToast({ title: '邀请信息无效', icon: 'none' });
      return;
    }
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    relationService
      .requestByShare(this.data.fromUserId)
      .then(() => {
        wx.showToast({ title: '已发送请求', icon: 'success' });
        setTimeout(() => wx.switchTab({ url: '/pages/friends/friends' }), 800);
      })
      .finally(() => this.setData({ submitting: false }));
  },

  onCancel() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});
