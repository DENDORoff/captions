import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z.string().min(8).max(128)
  .regex(/[A-Za-z]/, 'Пароль должен содержать букву')
  .regex(/[0-9]/, 'Пароль должен содержать цифру');
export const nameSchema = z.string().trim().min(1).max(80).optional();

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  marketingConsent: z.boolean().optional().default(false),
  dataConsent: z.literal(true, { errorMap: () => ({ message: 'Нужно согласие на обработку персональных данных' }) })
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128)
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  sourceType: z.enum(['upload', 'youtube', 'external']),
  sourceUrl: z.string().trim().url().max(2048).optional().or(z.literal('')),
  language: z.string().trim().min(2).max(16).default('ru')
});

export const cueSchema = z.object({
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  text: z.string().trim().min(1).max(500),
  words: z.array(z.object({
    startMs: z.number().int().min(0),
    endMs: z.number().int().min(0),
    text: z.string().min(1).max(100)
  })).optional().nullable()
}).refine(v => v.endMs > v.startMs, { message: 'Конец фразы должен быть позже начала' });

export const cuesArraySchema = z.array(cueSchema).max(5000);

export function parseOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map(i => i.message).join('; ');
    throw Object.assign(new Error(message || 'Некорректные данные'), { status: 400 });
  }
  return result.data;
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isAllowedVideoHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return ['youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com', 'vimeo.com', 'www.vimeo.com'].includes(h);
}
