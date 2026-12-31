import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.SEED_ADMIN_SENHA;
  const nome = process.env.SEED_ADMIN_NOME?.trim() || 'Administrador';
  const forcarAtualizacao = process.env.SEED_FORCE_UPDATE === 'true';

  if (!email || !senha) {
    console.error(
      '❌ Defina as variáveis SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA antes de executar o seed.'
    );
    process.exitCode = 1;
    return;
  }

  if (senha.length < 8) {
    console.error('❌ SEED_ADMIN_SENHA deve ter pelo menos 8 caracteres.');
    process.exitCode = 1;
    return;
  }

  const existente = await prisma.admin.findUnique({ where: { email } });

  if (existente && !forcarAtualizacao) {
    console.log(
      `ℹ️ Admin "${email}" já existe. Senha não foi alterada (use PUT /auth/senha, o Painel Admin ou SEED_FORCE_UPDATE=true para atualizar).`
    );
    return;
  }

  const senhaHash = await bcrypt.hash(senha, 12);

  if (existente && forcarAtualizacao) {
    await prisma.admin.update({
      where: { email },
      data: { nome, senhaHash, tokenVersion: { increment: 1 } },
    });
    console.log(`✅ Admin "${email}" atualizado com sucesso.`);
    return;
  }

  await prisma.admin.create({
    data: { nome, email, senhaHash },
  });
  console.log(`✅ Admin "${email}" criado com sucesso.`);
}

main()
  .catch((err) => {
    console.error('❌ Erro ao executar seed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
