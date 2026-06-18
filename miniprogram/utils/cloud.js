/**
 * 云函数调用统一封装
 * 所有云函数返回格式：{ code: 0, data: ..., msg: 'ok' }
 */
function call(name, data = {}) {
  return wx.cloud.callFunction({ name, data }).then((res) => {
    const result = res.result || {};
    if (result.code === 0) return result.data;
    const msg = result.msg || '请求失败';
    wx.showToast({ title: msg, icon: 'none' });
    throw new Error(msg);
  }).catch((err) => {
    console.error(`[cloud:${name}]`, err);
    if (!err.message || err.message === 'request:fail') {
      wx.showToast({ title: '网络异常', icon: 'none' });
    }
    throw err;
  });
}

// ====== Wish ======
const wishService = {
  list: (params) => call('wish', { action: 'list', ...params }),
  detail: (wishId) => call('wish', { action: 'detail', wishId }),
  create: (payload) => call('wish', { action: 'create', payload }),
  update: (wishId, patch) => call('wish', { action: 'update', wishId, patch }),
  remove: (wishId) => call('wish', { action: 'delete', wishId }),
};

// ====== Relation ======
const relationService = {
  list: () => call('relation', { action: 'list' }),
  pendingList: () => call('relation', { action: 'pendingList' }),
  requestByCode: (code) => call('relation', { action: 'requestByCode', code }),
  requestByShare: (fromUserId) => call('relation', { action: 'requestByShare', fromUserId }),
  accept: (relationId) => call('relation', { action: 'accept', relationId }),
  reject: (relationId) => call('relation', { action: 'reject', relationId }),
  unbind: (relationId) => call('relation', { action: 'unbind', relationId }),
};

// ====== Draw ======
const drawService = {
  do: (params) => call('draw', { action: 'do', ...params }),
  history: (params) => call('draw', { action: 'history', ...params }),
};

module.exports = {
  call,
  wishService,
  relationService,
  drawService,
};
