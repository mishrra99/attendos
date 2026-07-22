import sequelize from './config/database.js';
import User from './models/User.js';
import Payment from './models/Payment.js';
import Subscription from './models/Subscription.js';



// Define Associations
User.hasMany(Payment, { foreignKey: 'userId' });
Payment.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Subscription, { foreignKey: 'userId' });
Subscription.belongsTo(User, { foreignKey: 'userId' });

const initDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ PostgreSQL Database connected successfully.');
    
    // Sync models - using { alter: false } to prevent the constraint dropping error loop
    await sequelize.sync({ alter: false });
    console.log('✅ Database models synced.');


  } catch (error) {
    if (process.env.DATABASE_URL) {
      console.error('❌ Database connection failed:', error);
    } else {
      console.log('ℹ️ Waiting for DATABASE_URL for PostgreSQL connection...');
    }
  }
};

export { initDB, User, Payment, Subscription };
