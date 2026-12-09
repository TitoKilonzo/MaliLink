import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// Usage: npm run make-admin -- someone@example.com
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run make-admin -- <email>");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No user with email ${email}. Register first.`);
  const roles = Array.from(new Set([...user.roles, "ADMIN" as const]));
  await prisma.user.update({ where: { id: user.id }, data: { roles } });
  await prisma.auditLog.create({ data: { action: "ADMIN_GRANTED_VIA_CLI", entityType: "User", entityId: user.id } });
  console.log(`${email} is now an ADMIN. Sign out and back in to refresh your session.`);
}
main().catch(e => { console.error(e.message ?? e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
