const { Op } = require('sequelize');
const { User, Category } = require('../models');
const { isValidUuid } = require('../utils/validators');

const ALLOWED_CATEGORY_TYPES = ['income', 'expense'];

const getPgErrorCode = (err) => err?.parent?.code || err?.original?.code || err?.code;

const getStats = async (req, res) => {
  try {
    const [totalUsers, activeUsers, inactiveUsers, totalDefaultCategories] = await Promise.all([
      User.count({ where: { role: 'user' } }),
      User.count({ where: { role: 'user', is_active: true } }),
      User.count({ where: { role: 'user', is_active: false } }),
      Category.count({ where: { user_id: null } }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        total_users: totalUsers,
        active_users: activeUsers,
        inactive_users: inactiveUsers,
        total_default_categories: totalDefaultCategories,
      },
    });
  } catch (err) {
    console.error('getStats error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil statistik sistem.' });
  }
};

const getDefaultCategories = async (req, res) => {
  try {
    const typeFilter = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    if (typeFilter.length > 0 && !ALLOWED_CATEGORY_TYPES.includes(typeFilter)) {
      return res.status(400).json({ success: false, message: 'Filter tipe kategori harus income atau expense.' });
    }

    const where = { user_id: null };
    if (typeFilter.length > 0) {
      where.type = typeFilter;
    }
    if (search.length > 0) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const categories = await Category.findAll({
      where,
      order: [
        ['type', 'ASC'],
        ['name', 'ASC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: { categories },
    });
  } catch (err) {
    console.error('getDefaultCategories error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil kategori default.' });
  }
};

const getDefaultCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID kategori tidak valid.' });
    }

    const category = await Category.findOne({
      where: { id, user_id: null },
    });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Kategori default tidak ditemukan.' });
    }

    return res.status(200).json({
      success: true,
      data: { category },
    });
  } catch (err) {
    console.error('getDefaultCategoryById error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail kategori default.' });
  }
};

const createDefaultCategory = async (req, res) => {
  try {
    const { name, type, icon = 'category', color = '#546E7A' } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 50) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi (maks. 50 karakter).' });
    }

    const normalizedType = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!ALLOWED_CATEGORY_TYPES.includes(normalizedType)) {
      return res.status(400).json({ success: false, message: 'Tipe kategori harus income atau expense.' });
    }

    const normalizedIcon = typeof icon === 'string' && icon.trim().length > 0 ? icon.trim().slice(0, 50) : 'category';
    const normalizedColor = typeof color === 'string' && color.trim().length > 0 ? color.trim().slice(0, 20) : '#546E7A';

    const category = await Category.create({
      user_id: null,
      name: name.trim(),
      type: normalizedType,
      icon: normalizedIcon,
      color: normalizedColor,
    });

    return res.status(201).json({
      success: true,
      message: 'Kategori default berhasil ditambahkan.',
      data: { category },
    });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError' || getPgErrorCode(err) === '23505') {
      return res.status(409).json({ success: false, message: 'Kategori default dengan nama dan tipe tersebut sudah ada.' });
    }
    console.error('createDefaultCategory error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan kategori default.' });
  }
};

const updateDefaultCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID kategori tidak valid.' });
    }

    const category = await Category.findOne({
      where: { id, user_id: null },
    });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Kategori default tidak ditemukan.' });
    }

    const { name, type, icon, color } = req.body;

    const nextName = name !== undefined ? (typeof name === 'string' ? name.trim() : '') : category.name;
    if (!nextName || nextName.length > 50) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi (maks. 50 karakter).' });
    }

    const nextType = type !== undefined ? (typeof type === 'string' ? type.trim().toLowerCase() : '') : category.type;
    if (!ALLOWED_CATEGORY_TYPES.includes(nextType)) {
      return res.status(400).json({ success: false, message: 'Tipe kategori harus income atau expense.' });
    }

    const nextIcon = icon !== undefined && typeof icon === 'string' && icon.trim().length > 0
      ? icon.trim().slice(0, 50)
      : category.icon;
    const nextColor = color !== undefined && typeof color === 'string' && color.trim().length > 0
      ? color.trim().slice(0, 20)
      : category.color;

    await category.update({
      name: nextName,
      type: nextType,
      icon: nextIcon,
      color: nextColor,
    });

    return res.status(200).json({
      success: true,
      message: 'Kategori default berhasil diperbarui.',
      data: { category },
    });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError' || getPgErrorCode(err) === '23505') {
      return res.status(409).json({ success: false, message: 'Kategori default dengan nama dan tipe tersebut sudah ada.' });
    }
    console.error('updateDefaultCategory error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui kategori default.' });
  }
};

const deleteDefaultCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID kategori tidak valid.' });
    }

    const deletedCount = await Category.destroy({
      where: { id, user_id: null },
    });
    if (deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Kategori default tidak ditemukan.' });
    }

    return res.status(200).json({ success: true, message: 'Kategori default berhasil dihapus.' });
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError' || getPgErrorCode(err) === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Kategori default tidak dapat dihapus karena masih digunakan oleh transaksi pengguna.',
      });
    }
    console.error('deleteDefaultCategory error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus kategori default.' });
  }
};

const getUsers = async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = { role: 'user' };

    if (search.length > 0) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: ['id', 'name', 'email', 'role', 'is_active', 'created_at', 'updated_at'],
      order: [['created_at', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (err) {
    console.error('getUsers error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pengguna.' });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID pengguna tidak valid.' });
    }

    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Field is_active wajib bertipe boolean.' });
    }

    const user = await User.findOne({
      where: { id, role: 'user' },
      attributes: ['id', 'name', 'email', 'role', 'is_active', 'updated_at'],
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    await user.update({ is_active });

    return res.status(200).json({
      success: true,
      message: `Status akun pengguna berhasil ${is_active ? 'diaktifkan' : 'dinonaktifkan'}.`,
      data: { user },
    });
  } catch (err) {
    console.error('updateUserStatus error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengubah status pengguna.' });
  }
};

module.exports = {
  getStats,
  getDefaultCategories,
  getDefaultCategoryById,
  createDefaultCategory,
  updateDefaultCategory,
  deleteDefaultCategory,
  getUsers,
  updateUserStatus,
};
