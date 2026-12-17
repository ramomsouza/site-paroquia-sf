import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { prisma } from '../lib/prisma.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  alterarSenhaBodySchema,
  alterarSenhaResponseSchema,
  loginBodySchema,
  loginResponseSchema,
} from '../schemas/auth.schema.js';

export async function authRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  server.post(
    '/login',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 minute',
        },
      },
      schema: {
        body: loginBodySchema,
        response: {
          200: loginResponseSchema,
          400: erroResponseSchema,
          401: erroResponseSchema,
          429: erroResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, senha } = request.body;

      const admin = await prisma.admin.findUnique({ where: { email } });

      if (!admin || !(await bcrypt.compare(senha, admin.senhaHash))) {
        return reply.code(401).send({ erro: 'Email ou senha inválidos' });
      }

      const token = app.jwt.sign(
        { id: admin.id, nome: admin.nome, email: admin.email },
        { expiresIn: '8h' }
      );

      return {
        token,
        admin: { id: admin.id, nome: admin.nome, email: admin.email },
      };
    }
  );

  server.put(
    '/senha',
    {
      onRequest: [app.authenticate],
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      schema: {
        body: alterarSenhaBodySchema,
        response: {
          200: alterarSenhaResponseSchema,
          400: erroResponseSchema,
          401: erroResponseSchema,
          404: erroResponseSchema,
          429: erroResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { senhaAtual, novaSenha } = request.body;

      const admin = await prisma.admin.findUnique({
        where: { id: request.user.id },
      });

      if (!admin) {
        return reply.code(404).send({ erro: 'Administrador não encontrado' });
      }

      const senhaValida = await bcrypt.compare(senhaAtual, admin.senhaHash);
      if (!senhaValida) {
        // Retorna 400 (e não 401) para não ser confundido com sessão JWT expirada no frontend
        return reply.code(400).send({ erro: 'Senha atual incorreta' });
      }

      const senhaHash = await bcrypt.hash(novaSenha, 12);
      await prisma.admin.update({
        where: { id: admin.id },
        data: { senhaHash },
      });

      return { mensagem: 'Senha alterada com sucesso' };
    }
  );
}
