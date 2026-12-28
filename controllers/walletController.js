const { Op } = require('sequelize');
const { Wallet } = require('../models');
const { isValidUuid } = require('../utils/validators');

const ALLOWED_WALLET_TYPES = ['Tunai', 'Bank', 'E-Wallet', 'Lainnya'];

const getPgErrorCode = (err) => err?.parent?.code || err?.original?.code || err?.code;

const formatWallet = (wallet) => {
  const plain = wallet.toJSON ? wallet.toJSON() : wallet;
  return {
    ...plain,
    balance: Number(plain.balance),
  };
};

/**
 * Validate wallet input fields for create or update.
 * @returns {{ error?: string, data?: { name: string, type: string, balance: number } }}
 */
const validateWalletPayload = ({ name, type, balance }, isUpdate = false) => {
  if (!isUpdate || name !== undefined) {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return { error: 'Nama dompet wajib diisi.' };
    }
    if (name.trim().length > 50) {
      return { error: 'Nama dompet maksimal 50 karakter.' };
    }
  }

  if (!isUpdate || type !== undefined) {
    if (!type || !ALLOWED_WALLET_TYPES.includes(type)) {
      return {
        error: `Tipe dompet tidak valid. Pilihan: ${ALLOWED_WALLET_TYPES.join(', ')}.`,
      };
    }
  }

  let parsedBalance;
  if (balance !== undefined && balance !== null && balance !== '') {
    parsedBalance = Number(balance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      return { error: 'Saldo dompet harus berupa angka lebih dari atau sama dengan 0.' };
    }
  } else if (!isUpdate) {
    parsedBalance = 0;
  }

  return {
    data: {
      name: name !== undefined ? name.trim() : undefined,
      type,
      balance: parsedBalance,
    },
  };
};

/**
 * GET /api/wallets
 * List all wallets owned by the authenticated user, with optional ?search= filter.
 */
const getWallets = async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = { user_id: req.user.id };

    if (search.length > 0) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const rows = await Wallet.findAll({
      where,
      attributes: ['id', 'user_id', 'name', 'type', 'balance', 'created_at', 'updated_at'],
      order: [['created_at', 'ASC']],
    });

    const wallets = rows.map(formatWallet);
    const totalBalance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);

    return res.status(200).json({
      success: true,
      data: {
        wallets,
        total_balance: totalBalance,
      },
    });
  } catch (err) {
    console.error('getWallets error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil data dompet.',
    });
  }
};

/**
 * GET /api/wallets/:id
 * Get a single wallet owned by the authenticated user.
 */
const getWalletById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID dompet tidak valid.',
      });
    }

    const wallet = await Wallet.findOne({
      where: { id, user_id: req.user.id },
      attributes: ['id', 'user_id', 'name', 'type', 'balance', 'created_at', 'updated_at'],
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Dompet tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        wallet: formatWallet(wallet),
      },
    });
  } catch (err) {
    console.error('getWalletById error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat mengambil detail dompet.',
    });
  }
};

/**
 * POST /api/wallets
 * Create a new wallet for the authenticated user.
 */
const createWallet = async (req, res) => {
  try {
    const validation = validateWalletPayload(req.body, false);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { name, type, balance } = validation.data;

    const wallet = await Wallet.create({
      user_id: req.user.id,
      name,
      type,
      balance,
    });

    return res.status(201).json({
      success: true,
      message: 'Dompet berhasil ditambahkan.',
      data: {
        wallet: formatWallet(wallet),
      },
    });
  } catch (err) {
    console.error('createWallet error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat menambahkan dompet.',
    });
  }
};

/**
 * PUT /api/wallets/:id
 * Update an existing wallet owned by the authenticated user.
 */
const updateWallet = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID dompet tidak valid.',
      });
    }

    const wallet = await Wallet.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Dompet tidak ditemukan.',
      });
    }

    const validation = validateWalletPayload(req.body, true);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    await wallet.update({
      name: validation.data.name ?? wallet.name,
      type: validation.data.type ?? wallet.type,
      balance: validation.data.balance ?? Number(wallet.balance),
    });

    return res.status(200).json({
      success: true,
      message: 'Dompet berhasil diperbarui.',
      data: {
        wallet: formatWallet(wallet),
      },
    });
  } catch (err) {
    console.error('updateWallet error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat memperbarui dompet.',
    });
  }
};

/**
 * DELETE /api/wallets/:id
 * Delete a wallet owned by the authenticated user.
 */
const deleteWallet = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Format ID dompet tidak valid.',
      });
    }

    const deletedCount = await Wallet.destroy({
      where: { id, user_id: req.user.id },
    });

    if (deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Dompet tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Dompet berhasil dihapus.',
    });
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError' || getPgErrorCode(err) === '23503') {
      return res.status(409).json({
        success: false,
        message: 'Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.',
      });
    }

    console.error('deleteWallet error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat menghapus dompet.',
    });
  }
};

module.exports = {
  getWallets,
  getWalletById,
  createWallet,
  updateWallet,
  deleteWallet,
};
