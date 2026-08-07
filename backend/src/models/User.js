import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import bcrypt from 'bcryptjs';
import { encrypt } from '../utils/encryption.js';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('user', 'admin'),
    defaultValue: 'admin'
  },
  encryptedPass: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  adminDeviceId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  hardwareResetPassword: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Permanent trial tracking — never reset, never trusts frontend
  trialUsed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false
  },
  // AI Face recognition 128-float vector descriptor
  faceDescriptor: {
    type: DataTypes.JSONB,
    allowNull: true
  }
}, {
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.encryptedPass = encrypt(user.password);
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        user.encryptedPass = encrypt(user.password);
        user.password = await bcrypt.hash(user.password, 10);
      }
    }
  }
});

// Instance method to check password
User.prototype.validPassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

export default User;
