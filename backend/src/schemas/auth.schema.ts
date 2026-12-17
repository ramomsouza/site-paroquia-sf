import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.email('Email inválido'),
  senha: z.string().min(1, 'Senha é obrigatória'),
});

export const loginResponseSchema = z.object({
  token: z.string(),
  admin: z.object({
    id: z.uuid(),
    nome: z.string(),
    email: z.email(),
  }),
});

export const alterarSenhaBodySchema = z
  .object({
    senhaAtual: z.string().min(1, 'Senha atual é obrigatória'),
    novaSenha: z
      .string()
      .min(8, 'A nova senha deve ter pelo menos 8 caracteres')
      .max(128, 'A nova senha pode ter no máximo 128 caracteres'),
  })
  .refine((dados) => dados.novaSenha !== dados.senhaAtual, {
    message: 'A nova senha deve ser diferente da senha atual',
    path: ['novaSenha'],
  });

export const alterarSenhaResponseSchema = z.object({
  mensagem: z.string(),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
export type AlterarSenhaBody = z.infer<typeof alterarSenhaBodySchema>;
