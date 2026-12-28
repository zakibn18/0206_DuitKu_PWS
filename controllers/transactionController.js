const { Op, fn, col, where: sqlWhere, literal } = require('sequelize');
const { sequelize, Transaction, Wallet, Category } = require('../models');
const { isValidUuid, isValidDateString } = require('../utils/validators');

const ALLOWED_TRANSACTION_TYPES = ['income', 'expense'];

/**
 * Compute wallet balance delta for a transaction.
 * @param {'income' | 'expense'} type
 * @param {number} amount
 * @returns {number}
 */
const getBalanceDelta = (type, amount) => (type === 'income' ? amount : -amount);

const formatTransaction = (row) => {
  const plain = row.toJSON ? row.toJSON() : row;
  return {
    id: plain.id,
    user_id: plain.user_id,
    wallet_id: plain.wallet_id,
    wallet_name: plain.wallet?.name ?? null,
    wallet_type: plain.wallet?.type ?? null,
    category_id: plain.category_id,
    category_name: plain.category?.name ?? null,
    category_icon: plain.category?.icon ?? null,
    category_color: plain.category?.color ?? null,
    type: plain.type,
    amount: Number(plain.amount),
    transaction_date: plain.transaction_date,
    note: plain.note,
    created_at: plain.created_at,
    updated_at: plain.updated_at,
  };
};

/**
 * Validate transaction payload for create or update.
 */
const validateTransactionPayload = (
  { wallet_id, category_id, type, amount, transaction_date, note },
  isUpdate = false
) => {
  if (!isUpdate || wallet_id !== undefined) {
    if (!isValidUuid(wallet_id)) {
      return { error: 'Format ID dompet tidak valid.' };
    }
  }

  if (!isUpdate || category_id !== undefined) {
    if (!isValidUuid(category_id)) {
      return { error: 'Format ID kategori tidak valid.' };
    }
  }

  let normalizedType;
  if (!isUpdate || type !== undefined) {
    normalizedType = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!ALLOWED_TRANSACTION_TYPES.includes(normalizedType)) {
      return { error: 'Tipe transaksi tidak valid. Pilihan: income atau expense.' };
    }
  }

  let parsedAmount;
  if (!isUpdate || amount !== undefined) {
    parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return { error: 'Nominal transaksi harus lebih dari 0.' };
    }
  }

  if (!isUpdate || transaction_date !== undefined) {
    if (!isValidDateString(transaction_date)) {
      return { error: 'Format tanggal transaksi tidak valid. Gunakan format YYYY-MM-DD.' };
    }
  }

  let normalizedNote;
  if (note !== undefined) {
    if (note === null) {
      normalizedNote = null;
    } else if (typeof note === 'string') {
      const trimmed = note.trim();
      normalizedNote = trimmed.length > 0 ? trimmed : null;
    } else {
      return { error: 'Format catatan tidak valid.' };
    }
  } else if (!isUpdate) {
    normalizedNote = null;
  }

  return {
    data: {
      wallet_id,
      category_id,
      type: normalizedType,
      amount: parsedAmount,
      transaction_date,
      note: normalizedNote,
    },
  };
};

/**
 * Fetch a single transaction joined with wallet and category details.
 */
const fetchTransactionById = async (transactionId, userId, dbTransaction) => {
  const row = await Transaction.findOne({
    where: { id: transactionId, user_id: userId },
    include: [
      { model: Wallet, as: 'wallet', attributes: ['name', 'type'] },
      { model: Category, as: 'category', attributes: ['name', 'icon', 'color'] },
    ],
    transaction: dbTransaction,
  });

  return row ? formatTransaction(row) : null;
};

/**
 * Verify wallet ownership and category accessibility + type compatibility inside a DB transaction.
 */
const verifyWalletAndCategory = async (dbTransaction, userId, walletId, categoryId, type) => {
  const wallet = await Wallet.findOne({
    where: { id: walletId, user_id: userId },
    attributes: ['id'],
    lock: dbTransaction.LOCK.UPDATE,
    transaction: dbTransaction,
  });

  if (!wallet) {
    return { status: 404, error: 'Dompet tidak ditemukan.' };
  }

  const category = await Category.findOne({
    where: {
      id: categoryId,
      [Op.or]: [{ user_id: null }, { user_id: userId }],
    },
    attributes: ['id', 'type'],
    transaction: dbTransaction,
  });

  if (!category) {
    return { status: 404, error: 'Kategori tidak ditemukan.' };
  }

  if (category.type !== type) {
    return {
      status: 400,
      error: 'Tipe transaksi tidak sesuai dengan tipe kategori yang dipilih.',
    };
  }

  return { ok: true };
};

/**
 * GET /api/transactions
 * List user transactions ordered by newest date, with optional filters:
 * ?month=1..12, ?year=YYYY, ?type=income|expense, ?wallet_id=, ?category_id=, ?search=
 */
const getTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { month, year, type, wallet_id, category_id, search } = req.query;

    const conditions = [{ user_id: userId }];

    if (month !== undefined && month !== '') {
      const parsedMonth = Number(month);
      if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
        return res.status(400).json({
          success: false,
          message: 'Parameter bulan harus berupa angka 1 sampai 12.',
        });
      }
      conditions.push(sqlWhere(fn('EXTRACT', literal('MONTH FROM "Transaction"."transaction_date"')), parsedMonth));
    }

    if (year !== undefined && year !== '') {
      const parsedYear = Number(year);
      if (!Number.isInteger(parsedYear) || parsedYear < 2000) {
        return res.status(400).json({
          success: false,
          message: 'Parameter tahun tidak valid.',
        });
      }
      conditions.push(sqlWhere(fn('EXTRACT', literal('YEAR FROM "Transaction"."transaction_date"')), parsedYear));
    }

    if (typeof type === 'string' && type.trim().length > 0) {
      const normalizedType = type.trim().toLowerCase();
      if (!ALLOWED_TRANSACTION_TYPES.includes(normalizedType)) {
        return res.status(400).json({
          success: false,
          message: 'Filter tipe transaksi tidak valid. Pilihan: income atau expense.',
        });
      }
      conditions.push({ type: normalizedType });
    }

    if (typeof wallet_id === 'string' && wallet_id.trim().length > 0) {
      if (!isValidUuid(wallet_id.trim())) {
        return res.status(400).json({
          success: false,
          message: 'Format ID dompet tidak valid.',
        });
      }
      conditions.push({ wallet_id: wallet_id.trim() });
    }

    if (typeof category_id === 'string' && category_id.trim().length > 0) {
      if (!isValidUuid(category_id.trim())) {
        return res.status(400).json({
          success: false,
          message: 'Format ID kategori tidak valid.',
        });
      }
      conditions.push({ category_id: category_id.trim() });
    }

    if (typeof search === 'string' && search.trim().length > 0) {
      const pattern = `%${search.trim()}%`;
      conditions.push({
        [Op.or]: [
          { note: { [Op.iLike]: pattern } },
          sqlWhere(col('category.name'), { [Op.iLike]: pattern }),
        ],
      });
    }

    const rows = await Transaction.findAll({
      where: { [Op.and]: conditions },
      include: [
        { model: Wallet, as: 'wallet', attributes: ['name', 'type'] },
        { model: Category, as: 'category', attributes: ['name', 'icon', 'color'] },
      ],
      order: [
        ['transaction_date', 'DESC'],
        ['created_at', 'DESC'],
      ],
    });

    return res.status(200).json({
      success: true,
      data: {
        transactions: rows.map(formatTransaction),
      },
    });
  } catch (err) {
    console.error('getTransactions error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil data transaksi.',
    });
  }
};

/**
 * GET /api/transactions/:id
 * Get a single transaction owned by the authenticated user.
 */
const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID transaksi tidak valid.',
      });
    }

    const transaction = await fetchTransactionById(id, req.user.id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        transaction,
      },
    });
  } catch (err) {
    console.error('getTransactionById error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil detail transaksi.',
    });
  }
};

/**
 * POST /api/transactions
 * Atomically insert a transaction and update the target wallet balance.
 */
const createTransaction = async (req, res) => {
  const validation = validateTransactionPayload(req.body, false);
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { wallet_id, category_id, type, amount, transaction_date, note } = validation.data;
  const userId = req.user.id;
  const t = await sequelize.transaction();

  try {
    const relationCheck = await verifyWalletAndCategory(t, userId, wallet_id, category_id, type);
    if (relationCheck.error) {
      await t.rollback();
      return res.status(relationCheck.status).json({
        success: false,
        message: relationCheck.error,
      });
    }

    const delta = getBalanceDelta(type, amount);
    await Wallet.increment('balance', {
      by: delta,
      where: { id: wallet_id, user_id: userId },
      transaction: t,
    });

    const created = await Transaction.create(
      {
        user_id: userId,
        wallet_id,
        category_id,
        type,
        amount,
        transaction_date,
        note,
      },
      { transaction: t }
    );

    const createdTransaction = await fetchTransactionById(created.id, userId, t);

    await t.commit();

    return res.status(201).json({
      success: true,
      message: 'Transaksi berhasil dicatat.',
      data: {
        transaction: createdTransaction,
      },
    });
  } catch (err) {
    await t.rollback().catch(() => {});
    console.error('createTransaction error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mencatat transaksi.',
    });
  }
};

/**
 * PUT /api/transactions/:id
 * Atomically update a transaction: reverse old wallet balance effect and apply new effect.
 */
const updateTransaction = async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(400).json({
      success: false,
      message: 'Format ID transaksi tidak valid.',
    });
  }

  const validation = validateTransactionPayload(req.body, true);
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const userId = req.user.id;
  const t = await sequelize.transaction();

  try {
    const oldTrx = await Transaction.findOne({
      where: { id, user_id: userId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!oldTrx) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
    }

    const nextWalletId = validation.data.wallet_id ?? oldTrx.wallet_id;
    const nextCategoryId = validation.data.category_id ?? oldTrx.category_id;
    const nextType = validation.data.type ?? oldTrx.type;
    const nextAmount = validation.data.amount ?? Number(oldTrx.amount);
    const nextDate = validation.data.transaction_date ?? oldTrx.transaction_date;
    const nextNote = validation.data.note !== undefined ? validation.data.note : oldTrx.note;

    // Lock old wallet if wallet changed
    if (nextWalletId !== oldTrx.wallet_id) {
      await Wallet.findOne({
        where: { id: oldTrx.wallet_id, user_id: userId },
        attributes: ['id'],
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
    }

    const relationCheck = await verifyWalletAndCategory(
      t,
      userId,
      nextWalletId,
      nextCategoryId,
      nextType
    );
    if (relationCheck.error) {
      await t.rollback();
      return res.status(relationCheck.status).json({
        success: false,
        message: relationCheck.error,
      });
    }

    // Reverse old transaction effect on previous wallet
    const reverseOldDelta = -getBalanceDelta(oldTrx.type, Number(oldTrx.amount));
    await Wallet.increment('balance', {
      by: reverseOldDelta,
      where: { id: oldTrx.wallet_id, user_id: userId },
      transaction: t,
    });

    // Apply new transaction effect on target wallet
    const newDelta = getBalanceDelta(nextType, nextAmount);
    await Wallet.increment('balance', {
      by: newDelta,
      where: { id: nextWalletId, user_id: userId },
      transaction: t,
    });

    await oldTrx.update(
      {
        wallet_id: nextWalletId,
        category_id: nextCategoryId,
        type: nextType,
        amount: nextAmount,
        transaction_date: nextDate,
        note: nextNote,
      },
      { transaction: t }
    );

    const updatedTransaction = await fetchTransactionById(id, userId, t);

    await t.commit();

    return res.status(200).json({
      success: true,
      message: 'Transaksi berhasil diperbarui.',
      data: {
        transaction: updatedTransaction,
      },
    });
  } catch (err) {
    await t.rollback().catch(() => {});
    console.error('updateTransaction error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat memperbarui transaksi.',
    });
  }
};

/**
 * DELETE /api/transactions/:id
 * Atomically delete a transaction and restore the associated wallet balance.
 */
const deleteTransaction = async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    return res.status(400).json({
      success: false,
      message: 'Format ID transaksi tidak valid.',
    });
  }

  const userId = req.user.id;
  const t = await sequelize.transaction();

  try {
    const trx = await Transaction.findOne({
      where: { id, user_id: userId },
      attributes: ['id', 'wallet_id', 'type', 'amount'],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!trx) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
    }

    const reverseDelta = -getBalanceDelta(trx.type, Number(trx.amount));

    await Wallet.increment('balance', {
      by: reverseDelta,
      where: { id: trx.wallet_id, user_id: userId },
      transaction: t,
    });

    await trx.destroy({ transaction: t });

    await t.commit();

    return res.status(200).json({
      success: true,
      message: 'Transaksi berhasil dihapus dan saldo dompet telah dipulihkan.',
    });
  } catch (err) {
    await t.rollback().catch(() => {});
    console.error('deleteTransaction error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat menghapus transaksi.',
    });
  }
};

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
