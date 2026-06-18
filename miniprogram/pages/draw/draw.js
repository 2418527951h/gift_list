const { drawService, relationService } = require('../../utils/cloud');
const { CATEGORIES, LEVELS, PRICE_RANGES } = require('../../utils/constants');

Page({
  data: {
    // 目标选择
    targets: [], // [{ userId: 'me', label: '我自己' }, ...friends]
    targetIndex: 0,

    // 筛选条件
    categories: [{ value: '', label: '不限' }, ...CATEGORIES],
    categoryIndex: 0,
    levels: [{ value: 0, label: '不限' }, ...LEVELS],
    levelIndex: 0,
    priceRanges: PRICE_RANGES,
    priceIndex: 0,

    excludeDrawn: true, // 是否排除已抽过的

    // 抽签状态
    drawing: false,
    result: null, // 抽中的 wish
    candidatesCount: 0, // 候选数量提示
  },

  onLoad() {
    this.loadTargets();
  },

  // 用于其他页面切到本 tab 时设定目标用户
  setTargetUser(userId) {
    const idx = this.data.targets.findIndex((t) => t.userId === userId);
    if (idx >= 0) this.setData({ targetIndex: idx, result: null });
  },

  loadTargets() {
    relationService
      .list()
      .then((data) => {
        const friends = ((data && data.items) || []).map((f) => ({
          userId: f.userId,
          label: f.nickname || '好友',
        }));
        this.setData({
          targets: [{ userId: 'me', label: '我自己' }, ...friends],
        });
      })
      .catch(() => {
        this.setData({ targets: [{ userId: 'me', label: '我自己' }] });
      });
  },

  onTargetChange(e) {
    this.setData({ targetIndex: Number(e.detail.value), result: null });
  },
  onCategoryChange(e) {
    this.setData({ categoryIndex: Number(e.detail.value) });
  },
  onLevelChange(e) {
    this.setData({ levelIndex: Number(e.detail.value) });
  },
  onPriceChange(e) {
    this.setData({ priceIndex: Number(e.detail.value) });
  },
  onToggleExclude(e) {
    this.setData({ excludeDrawn: e.detail.value });
  },

  buildFilters() {
    const cat = this.data.categories[this.data.categoryIndex].value;
    const lv = this.data.levels[this.data.levelIndex].value;
    const range = this.data.priceRanges[this.data.priceIndex];
    return {
      category: cat || null,
      level: lv || null,
      priceMin: range.min == null ? null : range.min * 100, // 元 -> 分
      priceMax: range.max == null ? null : range.max * 100,
    };
  },

  onStartDraw() {
    if (this.data.drawing) return;
    const target = this.data.targets[this.data.targetIndex];
    if (!target) return;

    const filters = this.buildFilters();
    this.setData({ drawing: true, result: null });

    drawService
      .do({
        targetId: target.userId,
        filters,
        excludeDrawn: this.data.excludeDrawn,
      })
      .then((data) => {
        if (!data || !data.wish) {
          wx.showToast({ title: data && data.msg ? data.msg : '没有符合条件的心愿', icon: 'none' });
          this.setData({ candidatesCount: (data && data.candidatesCount) || 0 });
          return;
        }
        // 简单的揭晓动画：先延迟一下
        setTimeout(() => {
          this.setData({
            result: data.wish,
            candidatesCount: data.candidatesCount || 0,
          });
          wx.vibrateShort({ type: 'medium' });
        }, 800);
      })
      .finally(() => {
        setTimeout(() => this.setData({ drawing: false }), 800);
      });
  },

  onResultTap() {
    if (!this.data.result) return;
    wx.navigateTo({
      url: `/pages/wish-detail/wish-detail?id=${this.data.result._id}`,
    });
  },

  onGoHistory() {
    wx.navigateTo({ url: '/pages/draw-history/draw-history' });
  },
});
