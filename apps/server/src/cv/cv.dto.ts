import { CvDataSchema, LanguageSchema } from '@cv/types';
import { z } from 'zod';
export const CreateCvSchema = z.object({
  title: z.string().min(1), language: LanguageSchema,
  data: CvDataSchema, photoPath: z.string().nullable().optional(),
});
export const UpdateCvSchema = CreateCvSchema.partial();
export type CreateCvDto = z.infer<typeof CreateCvSchema>;
export type UpdateCvDto = z.infer<typeof UpdateCvSchema>;
