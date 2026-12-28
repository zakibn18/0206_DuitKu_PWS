const { Op } = require('sequelize');
const { SavingsGoal } = require('../models');
const { isValidUuid, isValidDateString } = require('../utils/validators');

const formatGoalRow = (row) => {
  const plain = row.toJSON ? row.toJSON() : row;
  const target = Number(plain.target_amount);
  const current = Number(plain.current_amount);
  const percentage = target > 0 ? Number(((current / target) * 100).toFixed(2)) : 0;
  return {
    ...plain,
    target_amount: target,
    current_amount: current,
    remaining: Math.max(0, target - current),
    percentage,
  };
};

const getSavingsGoals = async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = { user_id: req.user.id };

    if (search.length > 0) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const rows = await SavingsGoal.findAll({
      where,
      order: [
        ['deadline', 'ASC'],
        ['created_at', 'DESC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: { savings_goals: rows.map(formatGoalRow) },
    });
  } catch (err) {
    console.error('getSavingsGoals error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil data target tabungan.' });
  }
};

const getSavingsGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID target tabungan tidak valid.' });
    }

    const goal = await SavingsGoal.findOne({
      where: { id, user_id: req.user.id },
    });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Target tabungan tidak ditemukan.' });
    }

    return res.status(200).json({
      success: true,
      data: { savings_goal: formatGoalRow(goal) },
    });
  } catch (err) {
    console.error('getSavingsGoalById error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengambil detail target tabungan.' });
  }
};

const createSavingsGoal = async (req, res) => {
  try {
    const { name, target_amount, current_amount = 0, deadline } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'Nama target tabungan wajib diisi (maks. 100 karakter).' });
    }

    const parsedTarget = Number(target_amount);
    const parsedCurrent = Number(current_amount);

    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal target tabungan harus lebih dari 0.' });
    }
    if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0) {
      return res.status(400).json({ success: false, message: 'Nominal awal tabungan tidak boleh negatif.' });
    }
    if (!isValidDateString(deadline)) {
      return res.status(400).json({ success: false, message: 'Format tanggal tenggat tidak valid (YYYY-MM-DD).' });
    }

    const goal = await SavingsGoal.create({
      user_id: req.user.id,
      name: name.trim(),
      target_amount: parsedTarget,
      current_amount: parsedCurrent,
      deadline,
    });

    return res.status(201).json({
      success: true,
      message: 'Target tabungan berhasil ditambahkan.',
      data: { savings_goal: formatGoalRow(goal) },
    });
  } catch (err) {
    console.error('createSavingsGoal error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan target tabungan.' });
  }
};

const updateSavingsGoal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID target tabungan tidak valid.' });
    }

    const goal = await SavingsGoal.findOne({
      where: { id, user_id: req.user.id },
    });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Target tabungan tidak ditemukan.' });
    }

    const { name, target_amount, current_amount, deadline } = req.body;

    const nextName = name !== undefined ? (typeof name === 'string' ? name.trim() : '') : goal.name;
    if (!nextName || nextName.length > 100) {
      return res.status(400).json({ success: false, message: 'Nama target tabungan wajib diisi (maks. 100 karakter).' });
    }

    const nextTarget = target_amount !== undefined ? Number(target_amount) : Number(goal.target_amount);
    if (!Number.isFinite(nextTarget) || nextTarget <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal target tabungan harus lebih dari 0.' });
    }

    const nextCurrent = current_amount !== undefined ? Number(current_amount) : Number(goal.current_amount);
    if (!Number.isFinite(nextCurrent) || nextCurrent < 0) {
      return res.status(400).json({ success: false, message: 'Nominal terkumpul tidak boleh negatif.' });
    }

    const nextDeadline = deadline !== undefined ? deadline : goal.deadline;
    if (!isValidDateString(nextDeadline)) {
      return res.status(400).json({ success: false, message: 'Format tanggal tenggat tidak valid (YYYY-MM-DD).' });
    }

    await goal.update({
      name: nextName,
      target_amount: nextTarget,
      current_amount: nextCurrent,
      deadline: nextDeadline,
    });

    return res.status(200).json({
      success: true,
      message: 'Target tabungan berhasil diperbarui.',
      data: { savings_goal: formatGoalRow(goal) },
    });
  } catch (err) {
    console.error('updateSavingsGoal error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui target tabungan.' });
  }
};

/**
 * PATCH /api/savings-goals/:id/deposit
 * Increment current_amount independently without modifying any wallet balance.
 */
const depositSavingsGoal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID target tabungan tidak valid.' });
    }

    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal setoran harus lebih dari 0.' });
    }

    const goal = await SavingsGoal.findOne({
      where: { id, user_id: req.user.id },
    });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Target tabungan tidak ditemukan.' });
    }

    await goal.increment('current_amount', { by: amount });
    await goal.reload();

    return res.status(200).json({
      success: true,
      message: 'Setoran progres tabungan berhasil ditambahkan.',
      data: { savings_goal: formatGoalRow(goal) },
    });
  } catch (err) {
    console.error('depositSavingsGoal error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan setoran tabungan.' });
  }
};

const deleteSavingsGoal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ success: false, message: 'Format ID target tabungan tidak valid.' });
    }

    const deletedCount = await SavingsGoal.destroy({
      where: { id, user_id: req.user.id },
    });
    if (deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Target tabungan tidak ditemukan.' });
    }

    return res.status(200).json({ success: true, message: 'Target tabungan berhasil dihapus.' });
  } catch (err) {
    console.error('deleteSavingsGoal error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus target tabungan.' });
  }
};

module.exports = {
  getSavingsGoals,
  getSavingsGoalById,
  createSavingsGoal,
  updateSavingsGoal,
  depositSavingsGoal,
  deleteSavingsGoal,
  formatGoalRow,
};
