// 云函数：relation
// 职责：好友关系管理
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

async function getMe(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get();
  return r.data && r.data[0];
}

async function getUserById(id) {
  const r = await db.collection('users').doc(id).get().catch(() => null);
  return r && r.data;
}

// 排序保证 userA < userB，便于唯一约束
function pair(a, b) {
  return [a, b].sort();
}

async function createOrUpdateRelation(meId, otherId) {
  const [userA, userB] = pair(meId, otherId);
  const existRes = await db.collection('relations')
    .where({ userA, userB })
    .limit(1)
    .get();

  if (existRes.data && existRes.data[0]) {
    const r = existRes.data[0];
    if (r.status === 'accepted') return { code: 10, msg: '已经是好友了' };
    if (r.status === 'pending') {
      // 如果对方之前发起过，且我本次接受，则直接 accepted
      if (String(r.initiator) !== String(meId)) {
        await db.collection('relations').doc(r._id).update({
          data: { status: 'accepted', acceptedAt: new Date() },
        });
        return { code: 0, data: { relationId: r._id, status: 'accepted' } };
      }
      return { code: 11, msg: '请求已发送，等待对方确认' };
    }
    // 之前 rejected 的可以重发
    await db.collection('relations').doc(r._id).update({
      data: { status: 'pending', initiator: meId, createdAt: new Date() },
    });
    return { code: 0, data: { relationId: r._id, status: 'pending' } };
  }

  const now = new Date();
  const insertRes = await db.collection('relations').add({
    data: {
      userA,
      userB,
      status: 'pending',
      initiator: meId,
      createdAt: now,
      acceptedAt: null,
    },
  });
  return { code: 0, data: { relationId: insertRes._id, status: 'pending' } };
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const me = await getMe(OPENID);
  if (!me) return { code: 1, msg: '未登录' };

  const action = event.action;

  if (action === 'requestByCode') {
    const code = String(event.code || '').trim().toUpperCase();
    if (!code) return { code: 2, msg: '请输入邀请码' };
    const targetRes = await db.collection('users').where({ inviteCode: code }).limit(1).get();
    const target = targetRes.data && targetRes.data[0];
    if (!target) return { code: 3, msg: '邀请码无效' };
    if (String(target._id) === String(me._id)) return { code: 4, msg: '不能添加自己' };
    return await createOrUpdateRelation(me._id, target._id);
  }

  if (action === 'requestByShare') {
    const fromUserId = event.fromUserId;
    if (!fromUserId) return { code: 2, msg: '邀请信息无效' };
    if (String(fromUserId) === String(me._id)) return { code: 4, msg: '不能添加自己' };
    const target = await getUserById(fromUserId);
    if (!target) return { code: 3, msg: '邀请用户不存在' };
    return await createOrUpdateRelation(me._id, fromUserId);
  }

  if (action === 'accept') {
    const r = await db.collection('relations').doc(event.relationId).get().catch(() => null);
    if (!r || !r.data) return { code: 5, msg: '请求不存在' };
    const rel = r.data;
    if (String(rel.initiator) === String(me._id)) return { code: 6, msg: '无权操作' };
    if (![String(rel.userA), String(rel.userB)].includes(String(me._id))) return { code: 6, msg: '无权操作' };
    await db.collection('relations').doc(event.relationId).update({
      data: { status: 'accepted', acceptedAt: new Date() },
    });
    return { code: 0, data: { ok: true } };
  }

  if (action === 'reject') {
    const r = await db.collection('relations').doc(event.relationId).get().catch(() => null);
    if (!r || !r.data) return { code: 5, msg: '请求不存在' };
    const rel = r.data;
    if (![String(rel.userA), String(rel.userB)].includes(String(me._id))) return { code: 6, msg: '无权操作' };
    await db.collection('relations').doc(event.relationId).update({
      data: { status: 'rejected' },
    });
    return { code: 0, data: { ok: true } };
  }

  if (action === 'unbind') {
    const r = await db.collection('relations').doc(event.relationId).get().catch(() => null);
    if (!r || !r.data) return { code: 5, msg: '请求不存在' };
    const rel = r.data;
    if (![String(rel.userA), String(rel.userB)].includes(String(me._id))) return { code: 6, msg: '无权操作' };
    await db.collection('relations').doc(event.relationId).remove();
    return { code: 0, data: { ok: true } };
  }

  if (action === 'list') {
    // 我的好友列表（accepted）
    const res = await db.collection('relations')
      .where(_.or([
        { userA: me._id, status: 'accepted' },
        { userB: me._id, status: 'accepted' },
      ]))
      .orderBy('acceptedAt', 'desc')
      .limit(100)
      .get();

    const friendIds = res.data.map((r) => (String(r.userA) === String(me._id) ? r.userB : r.userA));
    if (friendIds.length === 0) return { code: 0, data: { items: [] } };

    const usersRes = await db.collection('users').where({ _id: _.in(friendIds) }).get();
    const userMap = {};
    usersRes.data.forEach((u) => (userMap[u._id] = u));

    const items = res.data.map((r) => {
      const otherId = String(r.userA) === String(me._id) ? r.userB : r.userA;
      const u = userMap[otherId] || {};
      return {
        relationId: r._id,
        userId: otherId,
        nickname: u.nickname || '',
        avatar: u.avatar || '',
        acceptedAt: r.acceptedAt,
      };
    });
    return { code: 0, data: { items } };
  }

  if (action === 'pendingList') {
    // 待我处理的（别人给我发的）
    const res = await db.collection('relations')
      .where(_.and([
        _.or([{ userA: me._id }, { userB: me._id }]),
        { status: 'pending' },
        { initiator: _.neq(me._id) },
      ]))
      .orderBy('createdAt', 'desc')
      .get();

    if (res.data.length === 0) return { code: 0, data: { items: [] } };

    const initiatorIds = res.data.map((r) => r.initiator);
    const usersRes = await db.collection('users').where({ _id: _.in(initiatorIds) }).get();
    const userMap = {};
    usersRes.data.forEach((u) => (userMap[u._id] = u));

    const items = res.data.map((r) => {
      const u = userMap[r.initiator] || {};
      return {
        relationId: r._id,
        nickname: u.nickname || '',
        avatar: u.avatar || '',
        createdAt: r.createdAt,
      };
    });
    return { code: 0, data: { items } };
  }

  return { code: 99, msg: '未知 action' };
};
