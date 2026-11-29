-- AlterTable
ALTER TABLE "orders" ADD COLUMN "discount" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "discountCode" TEXT,
ADD COLUMN "confirmationEmailSentAt" TIMESTAMP(3);
