import dotenv from 'dotenv';
dotenv.config();

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL SECURITY ERROR: JWT_SECRET environment variable is missing in production environment!');
    }
    console.warn('⚠️ SECURITY WARNING: JWT_SECRET not found in .env. Using development fallback key.');
    return 'attendos_dev_secret_key_change_in_production_2026';
  }
  return secret;
};

export default getJwtSecret;
