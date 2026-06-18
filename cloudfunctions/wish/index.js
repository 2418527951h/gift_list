// 云函数：wish
// 职责：心愿 CRUD，含权限检查
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

async function getMe(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get();
  return r.data && r.data[0];
}

// 是否已成为好友（accepted）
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

  if (action === 'create') {
    const p = event.payload || {};
    if (!p.title) return { code: 2, msg: '标题必填' };
    const now = new Date();
    const doc = {
      ownerId: me._id,
      title: String(p.title).slice(0, 100),
      price: Number(p.price) || 0,
      category: p.category || 'other',
      level: Number(p.level) || 1,
      visibility: ['private', 'friends', 'public'].includes(p.visibility) ? p.visibility : 'friends',
      images: Array.isArray(p.images) ? p.images.slice(0, 9) : [],
      sourceUrl: p.sourceUrl || '',
      description: p.description || '',
      status: 'wanted',
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };
    const res = await db.collection('wishes').add({ data: doc });
    return { code: 0, data: { wishId: res._id } };
  }

  if (action === 'update') {
    const wishId = event.wishId;
    const patch = event.patch || {};
    const wishRes = await db.collection('wishes').doc(wishId).get().catch(() => null);
    if (!wishRes || !wishRes.data) return { code: 3, msg: '心愿不存在' };
    if (String(wishRes.data.ownerId) !== String(me._id)) return { code: 4, msg: '无权操作' };

    const allowed = ['title', 'price', 'category', 'level', 'visibility', 'images', 'sourceUrl', 'description', 'status', 'isPinned'];
    const update = {};
    allowed.forEach((k) => {
      if (patch[k] !== undefined) update[k] = patch[k];
    });
    update.updatedAt = new Date();
    await db.collection('wishes').doc(wishId).update({ data: update });
    return { code: 0, data: { ok: true } };
  }

  if (action === 'delete') {
    const wishId = event.wishId;
    const wishRes = await db.collection('wishes').doc(wishId).get().catch(() => null);
    if (!wishRes || !wishRes.data) return { code: 3, msg: '心愿不存在' };
    if (String(wishRes.data.ownerId) !== String(me._id)) return { code: 4, msg: '无权操作' };
    await db.collection('wishes').doc(wishId).remove();
    return { code: 0, data: { ok: true } };
  }

  if (action === 'list') {
    const ownerId = event.ownerId === 'me' ? me._id : event.ownerId;
    if (!ownerId) return { code: 5, msg: '缺少 ownerId' };

    const isSelf = String(ownerId) === String(me._id);
    let visibilityCond;
    if (isSelf) {
      visibilityCond = {}; // 看自己 不限
    } else {
      const friend = await isFriend(me._id, ownerId);
      if (!friend) return { code: 6, msg: '不是好友，无法查看' };
      visibilityCond = { visibility: _.in(['friends', 'public']) };
    }

    const filters = event.filters || {};
    const query = { ownerId, ...visibilityCond };
    if (filters.category) query.category = filters.category;
    if (filters.level) query.level = filters.level;
    if (filters.priceMin != null && filters.priceMax != null) {
      query.price = _.gte(filters.priceMin).and(_.lte(filters.priceMax));
    } else if (filters.priceMin != null) {
      query.price = _.gte(filters.priceMin);
    } else if (filters.priceMax != null) {
      query.price = _.lte(filters.priceMax);
    }

    const page = Math.max(1, Number(event.page) || 1);
    const pageSize = Math.min(50, Number(event.pageSize) || 20);

    const res = await db.collection('wishes')
      .where(query)
      .orderBy('isPinned', 'desc')
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();

    return { code: 0, data: { items: res.data, page, pageSize } };
  }

  if (action === 'detail') {
    const wishId = event.wishId;
    const wishRes = await db.collection('wishes').doc(wishId).get().catch(() => null);
    if (!wishRes || !wishRes.data) return { code: 3, msg: '心愿不存在' };
    const w = wishRes.data;
    const isOwner = String(w.ownerId) === String(me._id);
    if (!isOwner) {
      // 校验可见性
      if (w.visibility === 'private') return { code: 7, msg: '该心愿不可见' };
      if (w.visibility === 'friends') {
        const ok = await isFriend(me._id, w.ownerId);
        if (!ok) return { code: 7, msg: '需要先成为好友才能查看' };
      }
    }
    return { code: 0, data: { wish: w, canEdit: isOwner } };
  }

  return { code: 99, msg: '未知 action' };
};
