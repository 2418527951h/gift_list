const app = getApp();

Page({
  data: {
    userInfo: null,
  },

  onShow() {
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo');
    this.setData({ userInfo });
  },

  onLogin() {
    app.login().then((userInfo) => this.setData({ userInfo }));
  },

  onUpdateProfile() {
    // 让用户更新昵称头像（小程序新接口需用户主动）
    wx.getUserProfile({
      desc: '用于完善资料',
      success: (res) => {
        const { nickName, avatarUrl } = res.userInfo;
        wx.cloud
          .callFunction({
            name: 'login',
            data: { action: 'updateProfile', nickname: nickName, avatar: avatarUrl },
          })
          .then((r) => {
            if (r.result && r.result.code === 0) {
              app.globalData.userInfo = r.result.data;
              wx.setStorageSync('userInfo', r.result.data);
              this.setData({ userInfo: r.result.data });
              wx.showToast({ title: '已更新', icon: 'success' });
            }
          });
      },
    });
  },

  onCopyCode() {
    const code = this.data.userInfo && this.data.userInfo.inviteCode;
    if (!code) return;
    wx.setClipboardData({
      data: code,
      success: () => wx.showToast({ title: '邀请码已复制' }),
    });
  },

  onShareInvite() {
    // 由 onShareAppMessage 处理
  },

  onShareAppMessage() {
    const u = this.data.userInfo || {};
    return {
      title: `${u.nickname || '我'} 邀请你成为好友，一起管理心愿清单`,
      path: `/pages/bind/bind?fromUserId=${u._id || ''}`,
    };
  },

  onGoHistory() {
    wx.navigateTo({ url: '/pages/draw-history/draw-history' });
  },
});
