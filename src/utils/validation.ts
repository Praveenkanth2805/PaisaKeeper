import { z } from "zod";

export const amountSchema = z
  .number()
  .int("Amount must be in paise.")
  .positive("Amount must be greater than zero.")
  .safe();

export const transactionSchema = z.object({
  type: z.enum(["income", "expense", "transfer"]),
  amount: amountSchema,
  title: z.string().trim().min(1, "Title is required.").max(100),
  description: z.string().trim().max(500).optional(),
  categoryId: z.string().min(1).max(50).optional(),
  accountId: z.string().uuid(),
  categoryDetail: z.string().trim().max(100, "Detail is too long.").optional(),
  destinationAccountId: z.string().uuid().optional(),
  paymentMethod: z.enum([
    "cash",
    "upi",
    "card",
    "net_banking",
    "bank_transfer",
    "other"
  ]),
  transactionDate: z.string().datetime()
}).superRefine((data, ctx) => {
    if (
    (data.categoryId === "other_expense" || data.categoryId === "other_income") &&
    !data.categoryDetail?.trim()
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["categoryDetail"],
      message: "Please enter the category detail."
    });
  }
  if (data.type === "transfer") {
    if (!data.destinationAccountId) {
      ctx.addIssue({
        code: "custom",
        path: ["destinationAccountId"],
        message: "Destination account is required."
      });
    }

    if (data.accountId === data.destinationAccountId) {
      ctx.addIssue({
        code: "custom",
        path: ["destinationAccountId"],
        message: "Choose a different destination account."
      });
    }
  } else if (data.destinationAccountId) {
    ctx.addIssue({
      code: "custom",
      path: ["destinationAccountId"],
      message: "Destination account is only valid for transfers."
    });
  }
});

export type TransactionValidationInput = z.infer<
  typeof transactionSchema
>;