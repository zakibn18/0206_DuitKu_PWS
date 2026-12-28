const { Op } = require('sequelize');
const { Category } = require('../models');
const { isValidUuid } = require('../utils/validators');

const ALLOWED_CATEGORY_TYPES = ['income', 'expense'];
const DEFAULT_ICON = 'category';
const DEFAULT_COLOR = '#546E7A';

const getPgErrorCode = (err) => err?.parent?.code || err?.original?.code || err?.code;

const formatCategory = (category) => {
  const plain = category.toJSON ? category.toJSON() : category;
  return {
    id: plain.id,
    user_id: plain.user_id,
    is_default: plain.user_id === null,
    name: plain.name,
    type: plain.type,
    icon: plain.icon,
    color: plain.color,
    created_at: plain.created_at,
    updated_at: plain.updated_at,
  };
};

/**
 * Validate category input fields for create or update.
 * @returns {{ error?: string, data?: { name?: string, type?: string, icon?: string, color?: string } }}
 */
const validateCategoryPayload = ({ name, type, icon, color }, isUpdate = false) => {
  if (!isUpdate || name !== undefined) {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return { error: 'Nama kategori wajib diisi.' };
    }
    if (name.trim().length > 50) {
      return { error: 'Nama kategori maksimal 50 karakter.' };
    }
  }

  let normalizedType;
  if (!isUpdate || type !== undefined) {
    normalizedType = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!ALLOWED_CATEGORY_TYPES.includes(normalizedType)) {
      return { error: 'Tipe kategori tidak valid. Pilihan: income atau expense.' };
    }
  }

  let normalizedIcon;
  if (icon !== undefined) {
    if (typeof icon !== 'string' || icon.trim().length === 0 || icon.trim().length > 50) {
      return { error: 'Nama ikon kategori tidak valid (maksimal 50 karakter).' };
    }
    normalizedIcon = icon.trim();
  } else if (!isUpdate) {
    normalizedIcon = DEFAULT_ICON;
  }

  let normalizedColor;
  if (color !== undefined) {
    if (typeof color !== 'string' || color.trim().length === 0 || color.trim().length > 20) {
      return { error: 'Kode warna kategori tidak valid (maksimal 20 karakter).' };
    }
    normalizedColor = color.trim();
  } else if (!isUpdate) {
    normalizedColor = DEFAULT_COLOR;
  }

  return {
    data: {
      name: name !== undefined ? name.trim() : undefined,
      type: normalizedType,
      icon: normalizedIcon,
      color: normalizedColor,
    },
  };
};

/**
 * Verify that a category exists and is owned by the current user (not a global default).
 */
const getMutableUserCategory = async (categoryId, userId) => {
  const category = await Category.findByPk(categoryId, {
    attributes: ['id', 'user_id', 'name', 'type', 'icon', 'color'],
  });

  if (!category) {
    return { status: 404, error: 'Kategori tidak ditemukan.' };
  }

  if (category.user_id === null) {
    return {
      status: 403,
      error: 'Kategori default tidak dapat diubah atau dihapus oleh pengguna.',
    };
  }

  if (category.user_id !== userId) {
    return {
      status: 403,
      error: 'Anda tidak memiliki izin untuk mengelola kategori ini.',
    };
  }

  return { category };
};

/**
 * GET /api/categories
 * List global default categories (user_id IS NULL) + custom categories owned by user.
 * Supports optional ?type=income|expense and ?search= query parameters.
 */
const getCategories = async (req, res) => {
  try {
    const userId = req.user.id;
    const typeFilter = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    if (typeFilter.length > 0 && !ALLOWED_CATEGORY_TYPES.includes(typeFilter)) {
      return res.status(400).json({
        success: false,
        message: 'Filter tipe kategori tidak valid. Pilihan: income atau expense.',
      });
    }

    const where = {
      [Op.or]: [{ user_id: null }, { user_id: userId }],
    };

    if (typeFilter.length > 0) {
      where.type = typeFilter;
    }

    if (search.length > 0) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const rows = await Category.findAll({
      where,
      attributes: ['id', 'user_id', 'name', 'type', 'icon', 'color', 'created_at', 'updated_at'],
      order: [
        [Category.sequelize.literal('(user_id IS NULL)'), 'DESC'],
        ['type', 'ASC'],
        ['name', 'ASC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: {
        categories: rows.map(formatCategory),
      },
    });
  } catch (err) {
    console.error('getCategories error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil data kategori.',
    });
  }
};

/**
 * GET /api/categories/:id
 * Get a single category if it is a global default or owned by the user.
 */
const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID kategori tidak valid.',
      });
    }

    const category = await Category.findOne({
      where: {
        id,
        [Op.or]: [{ user_id: null }, { user_id: req.user.id }],
      },
      attributes: ['id', 'user_id', 'name', 'type', 'icon', 'color', 'created_at', 'updated_at'],
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        category: formatCategory(category),
      },
    });
  } catch (err) {
    console.error('getCategoryById error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil detail kategori.',
    });
  }
};

/**
 * POST /api/categories
 * Create a custom category owned by the authenticated user.
 */
const createCategory = async (req, res) => {
  try {
    const validation = validateCategoryPayload(req.body, false);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { name, type, icon, color } = validation.data;

    const category = await Category.create({
      user_id: req.user.id,
      name,
      type,
      icon,
      color,
    });

    return res.status(201).json({
      success: true,
      message: 'Kategori kustom berhasil ditambahkan.',
      data: {
        category: formatCategory(category),
      },
    });
  } catch (err) {
    console.error('createCategory error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat menambahkan kategori.',
    });
  }
};

/**
 * PUT /api/categories/:id
 * Update a custom category owned by the authenticated user.
 * Rejects attempts to modify global default categories (user_id IS NULL) with HTTP 403.
 */
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID kategori tidak valid.',
      });
    }

    const check = await getMutableUserCategory(id, req.user.id);
    if (check.error) {
      return res.status(check.status).json({
        success: false,
        message: check.error,
      });
    }

    const validation = validateCategoryPayload(req.body, true);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const current = check.category;
    await current.update({
      name: validation.data.name ?? current.name,
      type: validation.data.type ?? current.type,
      icon: validation.data.icon ?? current.icon,
      color: validation.data.color ?? current.color,
    });

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      data: {
        category: formatCategory(current),
      },
    });
  } catch (err) {
    console.error('updateCategory error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat memperbarui kategori.',
    });
  }
};

/**
 * DELETE /api/categories/:id
 * Delete a custom category owned by the authenticated user.
 * Rejects attempts to delete global default categories (user_id IS NULL) with HTTP 403.
 */
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID kategori tidak valid.',
      });
    }

    const check = await getMutableUserCategory(id, req.user.id);
    if (check.error) {
      return res.status(check.status).json({
        success: false,
        message: check.error,
      });
    }

    await check.category.destroy();

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus.',
    });
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError' || getPgErrorCode(err) === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Kategori tidak dapat dihapus karena masih digunakan oleh transaksi.',
      });
    }

    console.error('deleteCategory error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat menghapus kategori.',
    });
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
