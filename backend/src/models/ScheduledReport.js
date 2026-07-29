import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ScheduledReport = sequelize.define('ScheduledReport', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  frequency: {
    type: DataTypes.STRING,
    defaultValue: 'weekly', // 'weekly' or 'monthly'
    allowNull: false
  },
  format: {
    type: DataTypes.STRING,
    defaultValue: 'pdf', // 'pdf' or 'csv'
    allowNull: false
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'active', // 'active' or 'paused'
    allowNull: false
  },
  lastSentAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  nextRunAt: {
    type: DataTypes.DATE,
    allowNull: false
  }
});

export default ScheduledReport;
