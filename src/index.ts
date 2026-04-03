import 'dotenv/config';
import app from './app';
import { config } from './config/env';
import { prisma } from './lib/prisma';

const PORT = config.port;

async function bootstrap() {
  try {
    // Verify database connection
    await prisma.$connect();
    console.log('✅ Database connected');

    app.listen(PORT, () => {
      console.log('');
      console.log('🚀 Zoovyn Finance API is running!');
      console.log(`   Local:   http://localhost:${PORT}`);
      console.log(`   Docs:    http://localhost:${PORT}/api/docs`);
      console.log(`   Health:  http://localhost:${PORT}/health`);
      console.log(`   Env:     ${config.nodeEnv}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

bootstrap();
