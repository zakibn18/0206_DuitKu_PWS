const { Op, col, where: sqlWhere, fn, literal } = require('sequelize');
const { Budget, Category, Transaction } = require('../models');
const { isValidUuid } = require('../utils/validators');

const getPgErrorCode = (err) => err?.parent?.code || err?.original?.code || err?.code;

const getBudgetStatus = (percentage) => {
  if (percentage >= 100) return 'danger';
  if (percentage >= 80) return 'warning';
  return 'safe';
};

const formatBudgetRow = (row, spent = 0) => {
  const plain = row.toJSON ? row.toJSON() : row;
  const limit = Number(plain.amount_limit);
  const spentAmount = Number(spent);
  const percentage = limit > 0 ? Number(((spentAmount / limit) * 100).toFixed(2)) : 0;

  return {
    id: plain.id,
    user_id: plain.user_id,
    category_id: plain.category_id,
    category_name: plain.category?.name ?? plain.category_name ?? null,
    category_icon: plain.category?.icon ?? plain.category_icon ?? null,
    category_color: plain.category?.color ?? plain.category_color ?? null,
    month: plain.month,
    year: plain.year,
    amount_limit: limit,
    spent: spentAmount,
    remaining: limit - spentAmount,
    percentage,
    status: getBudgetStatus(percentage),
    created_at: plain.created_at,
    updated_at: plain.updated_at,
  };
};

/**
 * Compute total expense spent for a single budget period.
 */
const calculateBudgetSpent = async (userId, categoryId, month, year) => {
  const total = await Transaction.sum('amount', {
    where: {
      [Op.and]: [
        { user_id: userId, category_id: categoryId, type: 'expense' },
        sqlWhere(fn('EXTRACT', literal('MONTH FROM "transaction_date"')), month),
        sqlWhere(fn('EXTRACT', literal('YEAR FROM "transaction_date"')), year),
      ],
    },
  });
  return Number(total || 0);
};

/**
 * Shared helper to fetch a budget with category details and calculated spent total.
 */
const fetchBudgetDetail = async (budgetId, userId) => {
  const budget = await Budget.findOne({
    where: { id: budgetId, user_id: userId },
    include: [{ model: Category, as: 'category', attributes: ['name', 'icon', 'color'] }],
  });

  if (!budget) return null;

  const spent = await calculateBudgetSpent(userId, budget.category_id, budget.month, budget.year);
  return formatBudgetRow(budget, spent);
};

const getBudgets = async (req, res) => {
  try {
    const { month, year, search } = req.query;
    const conditions = [{ user_id: req.user.id }];

    if (month !== undefined && month !== '') {
      const m = Number(month);
      if (!Number.isInteger(m) || m < 1 || m > 12) {
        return res.status(400).json({ success: false, message: 'Parameter bulan harus 1 sampai 12.' });
      }
      conditions.push({ month: m });
    }

    if (year !== undefined && year !== '') {
      const y = Number(year);
      if (!Number.isInteger(y) || y < 2000) {
        return res.status(400).json({ success: false, message: 'Parameter tahun tidak valid.' });
      }
      conditions.push({ year: y });
    }

    if (typeof search === 'string' && search.trim().length > 0) {
      conditions.push(sqlWhere(col('category.name'), { [Op.iLike]: `%${search.trim()}%` }));
    }

    const rows = await Budget.findAll({
      where: { [Op.and]: conditions },
      include: [{ model: Category, as: 'category', attributes: ['name', 'icon', 'color'] }],
      order: [
        ['year', 'DESC'],
        ['month', 'DESC'],
        [{ model: Category, as: 'category' }, 'name', 'ASC'],
      ],
    });

    const budgets = await Promise.all(
      rows.map(async (row) => {
        const spent = await calculateBudgetSpent(req.user.id, row.category_id, row.month, row.year);
        return formatBudgetRow(row, spent);
      })
    );

    return res.status(200).json({
      success: true,
      data: { budgets },
    });
  } catch (err) {
    console.error('getBudgets error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data anggaran.' });
  }
};

const getBudgetById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID anggaran tidak valid.' });
    }

    const budget = await fetchBudgetDetail(id, req.user.id);
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Anggaran tidak ditemukan.' });
    }

    return res.status(200).json({
      success: true,
      data: { budget },
    });
  } catch (err) {
    console.error('getBudgetById error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail anggaran.' });
  }
};

const createBudget = async (req, res) => {
  try {
    const { category_id, month, year, amount_limit } = req.body;
    if (!isValidUuid(category_id)) {
      return res.status(400).json({ success: false, message: 'Format ID kategori tidak valid.' });
    }

    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const parsedLimit = Number(amount_limit);

    if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
      return res.status(400).json({ success: false, message: 'Bulan harus berupa angka 1 sampai 12.' });
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 2000) {
      return res.status(400).json({ success: false, message: 'Tahun anggaran tidak valid.' });
    }
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      return res.status(400).json({ success: false, message: 'Batas anggaran harus lebih dari 0.' });
    }

    const category = await Category.findOne({
      where: {
        id: category_id,
        [Op.or]: [{ user_id: null }, { user_id: req.user.id }],
      },
      attributes: ['id', 'type'],
    });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }
    if (category.type !== 'expense') {
      return res.status(400).json({
        success: false,
        message: 'Anggaran hanya dapat dibuat untuk kategori pengeluaran (expense).',
      });
    }

    const created = await Budget.create({
      user_id: req.user.id,
      category_id,
      month: parsedMonth,
      year: parsedYear,
      amount_limit: parsedLimit,
    });

    const budget = await fetchBudgetDetail(created.id, req.user.id);

    return res.status(201).json({
      success: true,
      message: 'Anggaran bulanan berhasil ditambahkan.',
      data: { budget },
    });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError' || getPgErrorCode(err) === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Anggaran untuk kategori, bulan, dan tahun ini sudah ada.',
      });
    }
    console.error('createBudget error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan anggaran.' });
  }
};

const updateBudget = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID anggaran tidak valid.' });
    }

    const parsedLimit = Number(req.body.amount_limit);
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      return res.status(400).json({ success: false, message: 'Batas anggaran harus lebih dari 0.' });
    }

    const [updatedCount] = await Budget.update(
      { amount_limit: parsedLimit },
      { where: { id, user_id: req.user.id } }
    );
    if (updatedCount === 0) {
      return res.status(404).json({ success: false, message: 'Anggaran tidak ditemukan.' });
    }

    const budget = await fetchBudgetDetail(id, req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Anggaran berhasil diperbarui.',
      data: { budget },
    });
  } catch (err) {
    console.error('updateBudget error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui anggaran.' });
  }
};

const deleteBudget = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID anggaran tidak valid.' });
    }

    const deletedCount = await Budget.destroy({
      where: { id, user_id: req.user.id },
    });
    if (deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Anggaran tidak ditemukan.' });
    }

    return res.status(200).json({ success: true, message: 'Anggaran berhasil dihapus.' });
  } catch (err) {
    console.error('deleteBudget error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus anggaran.' });
  }
};

module.exports = {
  getBudgets,
  getBudgetById,
  createBudget,
  updateBudget,
  deleteBudget,
  formatBudgetRow,
};
