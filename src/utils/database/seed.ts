import { User } from '@/models';
import { UserRole } from '@/types/common';
import { logger } from '@/utils/logger';

interface AdminSeedData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * Default admin users to be created on first startup
 */
const DEFAULT_ADMINS: AdminSeedData[] = [
  {
    email: process.env['ADMIN_EMAIL'] || 'admin@test.com',
    password: process.env['ADMIN_PASSWORD'] || 'Admin@2025',
    firstName: 'System',
    lastName: 'Administrator',
  },
];

/**
 * Seed admin users if they don't exist
 */
export const seedAdminUsers = async (): Promise<void> => {
  try {
    logger.info('Checking for admin users...');

    for (const adminData of DEFAULT_ADMINS) {
      const existingAdmin = await User.findOne({ 
        email: adminData.email,
        role: UserRole.ADMIN 
      });

      if (!existingAdmin) {
        logger.info(`Creating admin user: ${adminData.email}`);
        
        const admin = new User({
          email: adminData.email,
          password: adminData.password,
          role: UserRole.ADMIN,
          profile: {
            firstName: adminData.firstName,
            lastName: adminData.lastName,
          },
          emailVerified: true, // Admin users are pre-verified
          isActive: true,
        });

        await admin.save();
        logger.info(`Admin user created successfully: ${adminData.email}`);
      } else {
        logger.info(`Admin user already exists: ${adminData.email}`);
      }
    }

    logger.info('Admin user seeding completed');
  } catch (error) {
    logger.error('Error seeding admin users:', error);
    throw error;
  }
};

/**
 * Check if any admin users exist in the system
 */
export const hasAdminUsers = async (): Promise<boolean> => {
  try {
    const adminCount = await User.countDocuments({ role: UserRole.ADMIN });
    return adminCount > 0;
  } catch (error) {
    logger.error('Error checking for admin users:', error);
    return false;
  }
};

/**
 * Get admin user statistics
 */
export const getAdminStats = async (): Promise<{
  totalAdmins: number;
  activeAdmins: number;
}> => {
  try {
    const [totalAdmins, activeAdmins] = await Promise.all([
      User.countDocuments({ role: UserRole.ADMIN }),
      User.countDocuments({ role: UserRole.ADMIN, isActive: true }),
    ]);

    return {
      totalAdmins,
      activeAdmins,
    };
  } catch (error) {
    logger.error('Error getting admin stats:', error);
    return {
      totalAdmins: 0,
      activeAdmins: 0,
    };
  }
};

/**
 * Initialize database with required data
 */
export const initializeDatabase = async (): Promise<void> => {
  try {
    logger.info('Initializing database...');
    
    // Seed admin users
    await seedAdminUsers();
    
    // Add other initialization tasks here if needed
    // e.g., default settings, categories, etc.
    
    logger.info('Database initialization completed');
  } catch (error) {
    logger.error('Database initialization failed:', error);
    throw error;
  }
};
