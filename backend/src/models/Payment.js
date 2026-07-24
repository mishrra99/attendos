import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  amount: {
    type: DataTypes.INTEGER, // in paise (INR)
    allowNull: false
  },
  currency: {
    type: DataTypes.STRING,
    defaultValue: 'INR'
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'captured'
  },
  planName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  planType: {
    type: DataTypes.ENUM('free_trial', 'starter', 'pro', 'enterprise'),
    allowNull: true
  },
  billingCycle: {
    type: DataTypes.ENUM('monthly', 'yearly', 'trial'),
    allowNull: true,
    defaultValue: 'monthly'
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  razorpayOrderId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  razorpayPaymentId: {
    type: DataTypes.STRING,
    allowNull: true
  }
});

export default Payment;
