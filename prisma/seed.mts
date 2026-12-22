import { PasswordHasher } from '@nestjs/authentication';
import { PrismaClient } from '@prisma/client';

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) {
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set');
}

const prisma = new PrismaClient();
const passwordHash = await new PasswordHasher().hash(password);

// Leaves an existing admin's password untouched, so re-running is safe.
await prisma.user.upsert({
  where: { email },
  update: {},
  create: { email, passwordHash, role: 'ADMIN' },
});
await prisma.$disconnect();
console.log(`Admin ready: ${email}`);
