import { z } from "zod";
import { USER_TYPES } from "@/lib/api/types";

export { USER_TYPES };

export const userTypeSchema = z.enum(USER_TYPES);

const optionalText = z.string().optional();

export const createUserInputSchema = z
  .object({
    username: z.string().min(1),
    email: z.string().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    userType: userTypeSchema,
    phone: optionalText,
    middleName: optionalText,
    organizationId: optionalText,
    preferredLanguageId: optionalText,
  })
  .strict();

export const updateUserInputSchema = z
  .object({
    username: optionalText,
    email: optionalText,
    phone: optionalText,
    firstName: optionalText,
    middleName: optionalText,
    lastName: optionalText,
    userType: userTypeSchema.optional(),
    organizationId: optionalText,
    preferredLanguageId: optionalText,
  })
  .strict();

export const assignUserRolesInputSchema = z
  .object({
    roleIds: z.array(z.string().min(1)).min(1),
    organizationId: optionalText,
  })
  .strict();

export type CreateUserInputValue = z.infer<typeof createUserInputSchema>;
export type UpdateUserInputValue = z.infer<typeof updateUserInputSchema>;
export type AssignUserRolesInputValue = z.infer<typeof assignUserRolesInputSchema>;
