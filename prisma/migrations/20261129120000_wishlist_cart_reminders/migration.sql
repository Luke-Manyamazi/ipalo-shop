-- AlterTable
ALTER TABLE "users" ADD COLUMN     "cartLastRemindedAt" TIMESTAMP(3),
ADD COLUMN     "cartRemindersOptOut" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cartRemindersSent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "cartUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "wishlist_items" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wishlist_items_productId_idx" ON "wishlist_items"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "wishlist_items_userId_productId_key" ON "wishlist_items"("userId", "productId");

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Supabase: block public (anon key) access; server uses the service-role key, which bypasses RLS.
ALTER TABLE "wishlist_items" ENABLE ROW LEVEL SECURITY;
