const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const SavingsGoal = sequelize.define(
  'SavingsGoal',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    target_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    current_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    deadline: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
  },
  {
    tableName: 'savings_goals',
  }
);

module.exports = SavingsGoal;
