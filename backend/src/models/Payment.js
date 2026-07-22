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
    type: DataTypes.INTEGER, // in paise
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
  razorpayOrderId: {
    type: DataTypes.STRING
  },
  razorpayPaymentId: {
    type: DataTypes.STRING
  }
});

export default Payment;
