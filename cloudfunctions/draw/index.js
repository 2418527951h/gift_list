// 云函数：draw
// 职责：抽签 & 历史
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

async function getMe(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get();
  return r.data && r.data[0];
}

async function isFriend(meId, otherId) {
  if (String(meId) === String(otherId)) return true;
  const [a, b] = [meId, otherId].sort();
  const r = await db.collection('relations')
    .where({ userA: a, userB: b, status: 'accepted' })
    .limit(1)
    .get();
  return r.data && r.data.length > 0;
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const me = await getMe(OPENID);
  if (!me) return { code: 1, msg: '未登录' };

  const action = event.action;

  if (action === 'do') {
    const targetId = event.targetId === 'me' ? me._id : event.targetId;
    if (!targetId) return { code: 2, msg: '缺少目标' };

    const isSelf = String(targetId) === String(me._id);
    if (!isSelf) {
      const ok = await isFriend(me._id, targetId);
      if (!ok) return { code: 3, msg: '不是好友，无法抽签' };
    }

    const filters = event.filters || {};
    const query = { ownerId: targetId, status: 'wanted' };
    if (!isSelf) query.visibility = _.in(['friends', 'public']);
    if (filters.category) query.category = filters.category;
    if (filters.level) query.level = filters.level;
    if (filters.priceMin != null && filters.priceMax != null) {
      query.price = _.gte(filters.priceMin).and(_.lte(filters.priceMax));
    } else if (filters.priceMin != null) {
      query.price = _.gte(filters.priceMin);
    } else if (filters.priceMax != null) {
      query.price = _.lte(filters.priceMax);
    }

    // 排除已抽过的（只看本人对此 targetId 的历史）
    if (event.excludeDrawn) {
      const drawnRes = await db.collection('draws')
        .where({ drawerId: me._id, targetId })
        .field({ resultWishIds: true })
        .get();
      const drawnIds = [];
      (drawnRes.data || []).forEach((d) => {
        (d.resultWishIds || []).forEach((id) => drawnIds.push(id));
      });
      if (drawnIds.length > 0) {
        query._id = _.nin(drawnIds);
      }
    }

    // 拿候选总数 + 抽一条
    const countRes = await db.collection('wishes').where(query).count();
    const total = countRes.total || 0;
    if (total === 0) {
      return { code: 0, data: { wish: null, candidatesCount: 0, msg: '没有符合条件的心愿' } };
    }
    const offset = Math.floor(Math.random() * total);
    const oneRes = await db.collection('wishes').where(query).skip(offset).limit(1).get();
    const wish = oneRes.data && oneRes.data[0];
    if (!wish) return { code: 0, data: { wish: null, candidatesCount: total } };

    // 写入抽签记录
    await db.collection('draws').add({
      data: {
        drawerId: me._id,
        targetId,
        filters,
        excludeDrawn: !!event.excludeDrawn,
        resultWishIds: [wish._id],
        createdAt: new Date(),
      },
    });

    return { code: 0, data: { wish, candidatesCount: total } };
  }

  if (action === 'history') {
    const page = Math.max(1, Number(event.page) || 1);
    const pageSize = Math.min(100, Number(event.pageSize) || 50);
    const res = await db.collection('draws')
      .where({ drawerId: me._id })
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    if (res.data.length === 0) return { code: 0, data: { items: [] } };

    // 拼装 wish 和 target 信息
    const wishIds = [];
    const targetIds = new Set();
    res.data.forEach((d) => {
      (d.resultWishIds || []).forEach((id) => wishIds.push(id));
      if (d.targetId) targetIds.add(d.targetId);
    });

    const [wishesRes, usersRes] = await Promise.all([
      wishIds.length > 0 ? db.collection('wishes').where({ _id: _.in(wishIds) }).get() : { data: [] },
      targetIds.size > 0 ? db.collection('users').where({ _id: _.in([...targetIds]) }).get() : { data: [] },
    ]);
    const wishMap = {};
    wishesRes.data.forEach((w) => (wishMap[w._id] = w));
    const userMap = {};
    usersRes.data.forEach((u) => (userMap[u._id] = u));

    const items = res.data.map((d) => {
      const wishId = (d.resultWishIds || [])[0];
      const u = userMap[d.targetId];
      return {
        _id: d._id,
        targetId: d.targetId,
        targetName: String(d.targetId) === String(me._id) ? '我自己' : (u && u.nickname) || '好友',
        wish: wishMap[wishId] || null,
        filters: d.filters || {},
        createdAt: d.createdAt,
      };
    });
    return { code: 0, data: { items } };
  }

  return { code: 99, msg: '未知 action' };
};
