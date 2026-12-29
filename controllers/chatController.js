const { Op, fn, where: sqlWhere, literal } = require('sequelize');
const { Wallet, Category, Transaction, Budget, SavingsGoal } = require('../models');

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 12000;

const formatRupiah = (value) => {
  const num = Number(value || 0);
  return 'Rp' + num.toLocaleString('id-ID', { maximumFractionDigits: 0 });
};

const getCurrentPeriod = () => {
  const now = new Date();
  return {
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    label: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
  };
};

const DEFAULT_SUGGESTIONS = [
  'Berapa total saldo saya?',
  'Ringkasan keuangan bulan ini',
  'Bagaimana status anggaran saya?',
  'Lihat target tabungan',
  '5 transaksi terakhir',
];

/**
 * Simple Indonesian/English keyword intent matcher for rule-based fallback.
 */
const detectIntent = (text) => {
  const msg = text.toLowerCase();

  if (/\b(saldo|dompet|wallet|balance|uang saya|rekening)\b/.test(msg)) return 'wallets';
  if (/\b(anggaran|budget|limit|batas|overbudget|boros)\b/.test(msg)) return 'budgets';
  if (/\b(tabung|tabungan|target|goal|saving|savings|nabung)\b/.test(msg)) return 'savings_goals';
  if (/\b(transaksi|riwayat|history|terakhir|terbaru)\b/.test(msg)) return 'recent_transactions';
  if (/\b(ringkasan|laporan|pemasukan|pengeluaran|income|expense|cash flow|cashflow|belanja|gaji|bulan ini)\b/.test(msg)) return 'summary';
  if (/\b(kategori|category|categories)\b/.test(msg)) return 'categories';
  if (/\b(halo|hai|hi|hello|hey|selamat|bantuan|help|menu|fitur|bisa apa)\b/.test(msg)) return 'greeting';

  return 'unknown';
};

const handleWallets = async (userId) => {
  const wallets = await Wallet.findAll({
    where: { user_id: userId },
    order: [['balance', 'DESC']],
  });

  if (wallets.length === 0) {
    return 'Kamu belum memiliki dompet. Tambahkan dompet terlebih dahulu lewat menu/endpoint POST /api/wallets.';
  }

  const total = wallets.reduce((sum, w) => sum + Number(w.balance), 0);
  const lines = wallets.map((w) => `- ${w.name} (${w.type}): ${formatRupiah(w.balance)}`);

  return `Total saldo kamu saat ini: ${formatRupiah(total)}\n\nRincian per dompet:\n${lines.join('\n')}`;
};

const handleSummary = async (userId) => {
  const { month, year, label } = getCurrentPeriod();

  const rows = await Transaction.findAll({
    where: {
      [Op.and]: [
        { user_id: userId },
        sqlWhere(fn('EXTRACT', literal('MONTH FROM "Transaction"."transaction_date"')), month),
        sqlWhere(fn('EXTRACT', literal('YEAR FROM "Transaction"."transaction_date"')), year),
      ],
    },
    include: [{ model: Category, as: 'category', attributes: ['name'] }],
  });

  let income = 0;
  let expense = 0;
  const expenseByCategory = {};

  for (const trx of rows) {
    const amount = Number(trx.amount);
    if (trx.type === 'income') {
      income += amount;
    } else {
      expense += amount;
      const catName = trx.category?.name || 'Lainnya';
      expenseByCategory[catName] = (expenseByCategory[catName] || 0) + amount;
    }
  }

  const net = income - expense;
  const topCategories = Object.entries(expenseByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, total]) => `- ${name}: ${formatRupiah(total)}`);

  let reply =
    `Ringkasan keuangan bulan ${label}:\n` +
    `- Pemasukan: ${formatRupiah(income)}\n` +
    `- Pengeluaran: ${formatRupiah(expense)}\n` +
    `- Selisih (Cash Flow): ${formatRupiah(net)} (${rows.length} transaksi)`;

  if (topCategories.length > 0) {
    reply += `\n\nPengeluaran terbesar:\n${topCategories.join('\n')}`;
  }

  return reply;
};

const handleBudgets = async (userId) => {
  const { month, year, label } = getCurrentPeriod();

  const budgets = await Budget.findAll({
    where: { user_id: userId, month, year },
    include: [{ model: Category, as: 'category', attributes: ['name'] }],
    order: [[{ model: Category, as: 'category' }, 'name', 'ASC']],
  });

  if (budgets.length === 0) {
    return `Belum ada anggaran yang diatur untuk bulan ${label}. Kamu bisa membuatnya lewat POST /api/budgets.`;
  }

  const lines = await Promise.all(
    budgets.map(async (b) => {
      const spent = Number(
        (await Transaction.sum('amount', {
          where: {
            [Op.and]: [
              { user_id: userId, category_id: b.category_id, type: 'expense' },
              sqlWhere(fn('EXTRACT', literal('MONTH FROM "transaction_date"')), month),
              sqlWhere(fn('EXTRACT', literal('YEAR FROM "transaction_date"')), year),
            ],
          },
        })) || 0
      );
      const limit = Number(b.amount_limit);
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const status = pct >= 100 ? 'MELEBIHI BATAS' : pct >= 80 ? 'WASPADA' : 'Aman';
      const catName = b.category?.name || 'Kategori';
      return `- ${catName}: ${formatRupiah(spent)} / ${formatRupiah(limit)} (${pct}% - ${status})`;
    })
  );

  return `Status anggaran bulan ${label}:\n${lines.join('\n')}`;
};

const handleSavingsGoals = async (userId) => {
  const goals = await SavingsGoal.findAll({
    where: { user_id: userId },
    order: [['deadline', 'ASC']],
  });

  if (goals.length === 0) {
    return 'Kamu belum memiliki target tabungan. Tambahkan target baru lewat POST /api/savings-goals.';
  }

  const lines = goals.map((g) => {
    const target = Number(g.target_amount);
    const current = Number(g.current_amount);
    const pct = target > 0 ? Math.round((current / target) * 100) : 0;
    return `- ${g.name}: ${formatRupiah(current)} / ${formatRupiah(target)} (${pct}%, tenggat ${g.deadline})`;
  });

  return `Daftar target tabungan kamu:\n${lines.join('\n')}`;
};

const handleRecentTransactions = async (userId) => {
  const transactions = await Transaction.findAll({
    where: { user_id: userId },
    include: [
      { model: Wallet, as: 'wallet', attributes: ['name'] },
      { model: Category, as: 'category', attributes: ['name'] },
    ],
    order: [
      ['transaction_date', 'DESC'],
      ['created_at', 'DESC'],
    ],
    limit: 5,
  });

  if (transactions.length === 0) {
    return 'Belum ada transaksi yang tercatat. Mulai catat transaksi lewat POST /api/transactions.';
  }

  const lines = transactions.map((t) => {
    const sign = t.type === 'income' ? '+' : '-';
    const cat = t.category?.name || 'Kategori';
    const wallet = t.wallet?.name || 'Dompet';
    const notePart = t.note ? ` (${t.note})` : '';
    return `- ${t.transaction_date} | ${cat}${notePart}: ${sign}${formatRupiah(t.amount)} [${wallet}]`;
  });

  return `5 transaksi terakhir kamu:\n${lines.join('\n')}`;
};

const handleCategories = async (userId) => {
  const [defaultCount, customCount] = await Promise.all([
    Category.count({ where: { user_id: null } }),
    Category.count({ where: { user_id: userId } }),
  ]);

  return (
    `Saat ini kamu bisa memakai total ${defaultCount + customCount} kategori:\n` +
    `- Kategori default global: ${defaultCount}\n` +
    `- Kategori kustom pribadi: ${customCount}`
  );
};

/**
 * Build a privacy-safe summary of the authenticated user's financial data for LLM context.
 * Excludes sensitive identifiers (password_hash, email, internal UUIDs).
 */
const buildFinancialContext = async (userId) => {
  const { month, year, label } = getCurrentPeriod();

  const [wallets, monthTransactions, budgets, goals, recent] = await Promise.all([
    Wallet.findAll({ where: { user_id: userId }, attributes: ['name', 'type', 'balance'], order: [['balance', 'DESC']] }),
    Transaction.findAll({
      where: {
        [Op.and]: [
          { user_id: userId },
          sqlWhere(fn('EXTRACT', literal('MONTH FROM "Transaction"."transaction_date"')), month),
          sqlWhere(fn('EXTRACT', literal('YEAR FROM "Transaction"."transaction_date"')), year),
        ],
      },
      include: [{ model: Category, as: 'category', attributes: ['name'] }],
    }),
    Budget.findAll({
      where: { user_id: userId, month, year },
      include: [{ model: Category, as: 'category', attributes: ['name'] }],
    }),
    SavingsGoal.findAll({
      where: { user_id: userId },
      attributes: ['name', 'target_amount', 'current_amount', 'deadline'],
      order: [['deadline', 'ASC']],
    }),
    Transaction.findAll({
      where: { user_id: userId },
      include: [
        { model: Wallet, as: 'wallet', attributes: ['name'] },
        { model: Category, as: 'category', attributes: ['name'] },
      ],
      order: [
        ['transaction_date', 'DESC'],
        ['created_at', 'DESC'],
      ],
      limit: 10,
    }),
  ]);

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance), 0);
  const walletLines = wallets.length > 0
    ? wallets.map((w) => `- ${w.name} (${w.type}): ${formatRupiah(w.balance)}`).join('\n')
    : '- Belum ada dompet';

  let income = 0;
  let expense = 0;
  const spentByCategory = {};
  for (const t of monthTransactions) {
    const amt = Number(t.amount);
    if (t.type === 'income') {
      income += amt;
    } else {
      expense += amt;
      const cat = t.category?.name || 'Lainnya';
      spentByCategory[cat] = (spentByCategory[cat] || 0) + amt;
    }
  }

  const budgetLines = budgets.length > 0
    ? budgets.map((b) => {
        const cat = b.category?.name || 'Kategori';
        const limit = Number(b.amount_limit);
        const spent = spentByCategory[cat] || 0;
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        return `- ${cat}: ${formatRupiah(spent)} / ${formatRupiah(limit)} (${pct}%)`;
      }).join('\n')
    : '- Belum ada anggaran bulan ini';

  const goalLines = goals.length > 0
    ? goals.map((g) => `- ${g.name}: ${formatRupiah(g.current_amount)} / ${formatRupiah(g.target_amount)} (tenggat ${g.deadline})`).join('\n')
    : '- Belum ada target tabungan';

  const recentLines = recent.length > 0
    ? recent.map((t) => {
        const sign = t.type === 'income' ? '+' : '-';
        const note = t.note ? ` (${t.note})` : '';
        return `- ${t.transaction_date} | ${t.category?.name || 'Kategori'}${note}: ${sign}${formatRupiah(t.amount)} [${t.wallet?.name || 'Dompet'}]`;
      }).join('\n')
    : '- Belum ada transaksi';

  return (
    `Periode aktif: ${label}\n` +
    `Total saldo: ${formatRupiah(totalBalance)}\n` +
    `Dompet:\n${walletLines}\n\n` +
    `Ringkasan bulan ini:\n- Pemasukan: ${formatRupiah(income)}\n- Pengeluaran: ${formatRupiah(expense)}\n- Cash Flow: ${formatRupiah(income - expense)}\n\n` +
    `Anggaran bulan ini:\n${budgetLines}\n\n` +
    `Target tabungan:\n${goalLines}\n\n` +
    `10 transaksi terakhir:\n${recentLines}`
  );
};

/**
 * Call Google Gemini API with timeout. Returns reply text or null on failure/missing key.
 */
const askGemini = async ({ userName, context, message }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt =
    'Kamu adalah asisten keuangan pribadi bernama DuitKu Assistant. ' +
    'Jawab dalam Bahasa Indonesia yang ramah, ringkas, jelas, dan akurat. ' +
    'Gunakan HANYA data keuangan pengguna yang diberikan di bawah ini untuk angka/nominal — jangan mengarang data. ' +
    'Jika diminta saran penghematan atau analisis, berikan tips praktis berdasarkan data tersebut. ' +
    'Jangan gunakan format markdown tabel atau heading besar; gunakan teks biasa dan bullet "-" bila perlu.';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Nama pengguna: ${userName}\n\nData keuangan pengguna:\n${context}\n\nPertanyaan pengguna: ${message}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 600,
        },
      }),
    });

    if (!response.ok) {
      console.warn(`Gemini API returned status ${response.status}; falling back to rule-based.`);
      return null;
    }

    const result = await response.json();
    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch (err) {
    console.warn('Gemini API request failed; falling back to rule-based:', err.message);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Rule-based fallback handler using direct Sequelize queries.
 */
const runRuleBasedReply = async ({ userId, userName, intent }) => {
  switch (intent) {
    case 'wallets':
      return handleWallets(userId);
    case 'summary':
      return handleSummary(userId);
    case 'budgets':
      return handleBudgets(userId);
    case 'savings_goals':
      return handleSavingsGoals(userId);
    case 'recent_transactions':
      return handleRecentTransactions(userId);
    case 'categories':
      return handleCategories(userId);
    case 'greeting':
      return (
        `Halo ${userName}! Saya asisten keuangan DuitKu.\n` +
        'Saya bisa membantu mengecek data keuanganmu secara langsung, misalnya:\n' +
        '- Total saldo & rincian dompet\n' +
        '- Ringkasan pemasukan & pengeluaran bulan ini\n' +
        '- Status anggaran bulanan\n' +
        '- Progres target tabungan\n' +
        '- 5 transaksi terakhir'
      );
    default:
      return 'Maaf, saya belum memahami pertanyaan itu. Coba tanyakan tentang saldo dompet, ringkasan bulan ini, anggaran, target tabungan, kategori, atau transaksi terakhir.';
  }
};

/**
 * POST /api/chat
 * Hybrid DuitKu financial assistant: uses Gemini AI with live user context when
 * GEMINI_API_KEY is configured, and gracefully falls back to rule-based responses.
 */
const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pesan tidak boleh kosong.',
      });
    }

    const trimmed = message.trim();
    if (trimmed.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Pesan maksimal 500 karakter.',
      });
    }

    const userId = req.user.id;
    const userName = req.user.name;
    const intent = detectIntent(trimmed);

    let reply = null;
    let mode = 'rule-based';

    if (process.env.GEMINI_API_KEY) {
      const context = await buildFinancialContext(userId);
      const aiReply = await askGemini({ userName, context, message: trimmed });
      if (aiReply) {
        reply = aiReply;
        mode = 'ai';
      }
    }

    if (!reply) {
      reply = await runRuleBasedReply({ userId, userName, intent });
    }

    return res.status(200).json({
      success: true,
      data: {
        reply,
        mode,
        intent,
        suggestions: DEFAULT_SUGGESTIONS,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('sendMessage error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat memproses pesan chatbot.',
    });
  }
};

module.exports = {
  sendMessage,
  detectIntent,
};
