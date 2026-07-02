const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Seeding database...');

    // Create default admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.adminUser.upsert({
      where: { username: 'admin' },
      update: {},
      create: {
        username: 'admin',
        email: 'admin@kodebayar.local',
        password: hashedPassword,
        isActive: true
      }
    });

    console.log('✓ Default admin user created/updated');
    console.log('  Username: admin');
    console.log('  Password: admin123');
    console.log('  Please change this password after first login!');

    console.log('\n✓ Database seeding completed successfully');
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
