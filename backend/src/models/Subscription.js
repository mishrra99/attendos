import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Subscription = sequelize.define('Subscription', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  userEmail: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Canonical plan identifier
  planType: {
    type: DataTypes.ENUM('free_trial', 'starter', 'pro', 'enterprise'),
    allowNull: false,
    defaultValue: 'free_trial'
  },
  // Display name (e.g. "Free Trial", "Starter", "Pro", "Enterprise")
  planName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  billingCycle: {
    type: DataTypes.ENUM('monthly', 'yearly', 'trial'),
    defaultValue: 'trial'
  },
  status: {
    type: DataTypes.ENUM('active', 'expired', 'cancelled', 'trial', 'pending_payment'),
    defaultValue: 'trial'
  },
  // Timestamps
  purchaseDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  activationDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  lastPaymentDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  renewalDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  // Plan limits
  employeeLimit: {
    type: DataTypes.INTEGER,
    defaultValue: -1 // -1 = unlimited
  },
  // Feature flags stored as JSON
  features: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  // Razorpay references
  razorpaySubscriptionId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  razorpayOrderId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Portal credentials (preserved from legacy)
  portalEmail: {
    type: DataTypes.STRING,
    allowNull: true
  },
  portalPassword: {
    type: DataTypes.STRING,
    allowNull: true
  }
});

export default Subscription;
