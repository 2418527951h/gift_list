// 云函数：login
// 职责：根据 openid 查询/创建用户；支持更新昵称头像
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 生成 6 位邀请码
function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 去掉易混字符
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function ensureUniqueInviteCode() {
  for (let i = 0; i < 5; i++) {
    const code = genInviteCode();
    const exist = await db.collection('users').where({ inviteCode: code }).count();
    if (exist.total === 0) return code;
  }
  // 兜底：加时间戳
  return genInviteCode() + Date.now().toString(36).slice(-2);
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) return { code: 1, msg: '获取 openid 失败' };

  const usersCol = db.collection('users');
  const action = event.action || 'login';

  // 1. 登录 / 注册
  if (action === 'login') {
    const found = await usersCol.where({ openid }).limit(1).get();
    if (found.data && found.data[0]) {
      return { code: 0, data: { ...found.data[0], isNew: false } };
    }

    const inviteCode = await ensureUniqueInviteCode();
    const now = new Date();
    const newUser = {
      openid,
      unionid: wxContext.UNIONID || '',
      nickname: '',
      avatar: '',
      inviteCode,
      createdAt: now,
      updatedAt: now,
    };
    const insertRes = await usersCol.add({ data: newUser });
    return { code: 0, data: { _id: insertRes._id, ...newUser, isNew: true } };
  }

  // 2. 更新昵称头像
  if (action === 'updateProfile') {
    const patch = {
      nickname: event.nickname || '',
      avatar: event.avatar || '',
      updatedAt: new Date(),
    };
    await usersCol.where({ openid }).update({ data: patch });
    const found = await usersCol.where({ openid }).limit(1).get();
    return { code: 0, data: found.data && found.data[0] };
  }

  return { code: 2, msg: '未知 action' };
};
