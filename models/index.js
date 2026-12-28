const { sequelize } = require('../config/db');
const User = require('./User');
const Wallet = require('./Wallet');
const Category = require('./Category');
const Transaction = require('./Transaction');
const Budget = require('./Budget');
const SavingsGoal = require('./SavingsGoal');

// User <-> Wallet (1 : N)
User.hasMany(Wallet, { foreignKey: 'user_id', as: 'wallets', onDelete: 'CASCADE' });
Wallet.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> Category (1 : 0..N; user_id IS NULL = global default category)
User.hasMany(Category, { foreignKey: 'user_id', as: 'categories', onDelete: 'CASCADE' });
Category.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> Transaction (1 : N)
User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions', onDelete: 'CASCADE' });
Transaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Wallet <-> Transaction (1 : N)
Wallet.hasMany(Transaction, { foreignKey: 'wallet_id', as: 'transactions', onDelete: 'RESTRICT' });
Transaction.belongsTo(Wallet, { foreignKey: 'wallet_id', as: 'wallet' });

// Category <-> Transaction (1 : N)
Category.hasMany(Transaction, { foreignKey: 'category_id', as: 'transactions', onDelete: 'RESTRICT' });
Transaction.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// User <-> Budget (1 : N)
User.hasMany(Budget, { foreignKey: 'user_id', as: 'budgets', onDelete: 'CASCADE' });
Budget.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Category <-> Budget (1 : N)
Category.hasMany(Budget, { foreignKey: 'category_id', as: 'budgets', onDelete: 'CASCADE' });
Budget.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// User <-> SavingsGoal (1 : N)
User.hasMany(SavingsGoal, { foreignKey: 'user_id', as: 'savings_goals', onDelete: 'CASCADE' });
SavingsGoal.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  User,
  Wallet,
  Category,
  Transaction,
  Budget,
  SavingsGoal,
};
