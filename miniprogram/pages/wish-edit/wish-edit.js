const { wishService } = require('../../utils/cloud');
const { CATEGORIES, LEVELS, VISIBILITIES } = require('../../utils/constants');
const { yuanToCents, centsToYuan } = require('../../utils/format');

Page({
  data: {
    isEdit: false,
    wishId: '',

    title: '',
    priceYuan: '',
    description: '',
    sourceUrl: '',
    images: [], // 云存储 fileID 数组

    categories: CATEGORIES,
    levels: LEVELS,
    visibilities: VISIBILITIES,

    categoryIndex: 0,
    levelIndex: 0,
    visibilityIndex: 1, // 默认 friends

    submitting: false,
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ isEdit: true, wishId: options.id });
      wx.setNavigationBarTitle({ title: '编辑心愿' });
      this.loadDetail(options.id);
    }
  },

  loadDetail(id) {
    wx.showLoading({ title: '加载中', mask: true });
    wishService
      .detail(id)
      .then((data) => {
        const w = (data && data.wish) || {};
        const categoryIndex = Math.max(
          0,
          CATEGORIES.findIndex((c) => c.value === w.category)
        );
        const levelIndex = Math.max(
          0,
          LEVELS.findIndex((l) => l.value === w.level)
        );
        const visibilityIndex = Math.max(
          0,
          VISIBILITIES.findIndex((v) => v.value === w.visibility)
        );
        this.setData({
          title: w.title || '',
          priceYuan: centsToYuan(w.price),
          description: w.description || '',
          sourceUrl: w.sourceUrl || '',
          images: w.images || [],
          categoryIndex,
          levelIndex,
          visibilityIndex,
        });
      })
      .finally(() => wx.hideLoading());
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [field]: e.detail.value });
  },

  onCategoryChange(e) {
    this.setData({ categoryIndex: Number(e.detail.value) });
  },
  onLevelChange(e) {
    this.setData({ levelIndex: Number(e.detail.value) });
  },
  onVisibilityChange(e) {
    this.setData({ visibilityIndex: Number(e.detail.value) });
  },

  // 选择并上传图片
  onChooseImage() {
    const that = this;
    wx.chooseMedia({
      count: 9 - this.data.images.length,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success(res) {
        const tempFiles = res.tempFiles || [];
        wx.showLoading({ title: '上传中', mask: true });
        Promise.all(tempFiles.map((f) => that.uploadOne(f.tempFilePath)))
          .then((fileIDs) => {
            that.setData({ images: that.data.images.concat(fileIDs) });
          })
          .catch((err) => {
            console.error(err);
            wx.showToast({ title: '上传失败', icon: 'none' });
          })
          .finally(() => wx.hideLoading());
      },
    });
  },

  uploadOne(tempPath) {
    const ext = tempPath.split('.').pop();
    const cloudPath = `wishes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    return wx.cloud
      .uploadFile({ cloudPath, filePath: tempPath })
      .then((res) => res.fileID);
  },

  onRemoveImage(e) {
    const { index } = e.currentTarget.dataset;
    const images = this.data.images.slice();
    images.splice(index, 1);
    this.setData({ images });
  },

  onSubmit() {
    if (this.data.submitting) return;
    const title = this.data.title.trim();
    if (!title) {
      wx.showToast({ title: '请填写标题', icon: 'none' });
      return;
    }
    const payload = {
      title,
      price: yuanToCents(this.data.priceYuan),
      category: CATEGORIES[this.data.categoryIndex].value,
      level: LEVELS[this.data.levelIndex].value,
      visibility: VISIBILITIES[this.data.visibilityIndex].value,
      description: this.data.description.trim(),
      sourceUrl: this.data.sourceUrl.trim(),
      images: this.data.images,
    };

    this.setData({ submitting: true });
    const task = this.data.isEdit
      ? wishService.update(this.data.wishId, payload)
      : wishService.create(payload);

    task
      .then(() => {
        wx.showToast({ title: '保存成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
      })
      .finally(() => this.setData({ submitting: false }));
  },

  onDelete() {
    if (!this.data.isEdit) return;
    wx.showModal({
      title: '确认删除？',
      success: (res) => {
        if (!res.confirm) return;
        wishService.remove(this.data.wishId).then(() => {
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 600);
        });
      },
    });
  },
});
