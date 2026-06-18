// app.js
App({
  globalData: {
    userInfo: null, // { _id, openid, nickname, avatar, inviteCode }
    cloudEnvId: 'TOUCHANGE-TO-YOUR-CLOUD-ENV-ID', // 在云开发控制台获取，替换这里
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库版本过低，请升级到 2.2.3 以上');
      return;
    }
    wx.cloud.init({
      env: this.globalData.cloudEnvId,
      traceUser: true,
    });

    // 启动时自动登录
    this.login();
  },

  /**
   * 调用 login 云函数完成登录 / 注册
   * @returns {Promise<object>} userInfo
   */
  login() {
    return wx.cloud
      .callFunction({ name: 'login' })
      .then((res) => {
        if (res.result && res.result.code === 0) {
          this.globalData.userInfo = res.result.data;
          wx.setStorageSync('userInfo', res.result.data);
          return res.result.data;
        }
        throw new Error((res.result && res.result.msg) || '登录失败');
      })
      .catch((err) => {
        console.error('[login] error:', err);
        wx.showToast({ title: '登录失败', icon: 'none' });
        throw err;
      });
  },
});
