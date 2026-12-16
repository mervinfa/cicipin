ALTER TABLE "Vendor"
  ADD CONSTRAINT vendor_base_pair CHECK (("baseLat" IS NULL) = ("baseLng" IS NULL)),
  ADD CONSTRAINT vendor_live_pair CHECK (("liveLat" IS NULL) = ("liveLng" IS NULL)),
  ADD CONSTRAINT vendor_base_range CHECK ("baseLat" BETWEEN -90 AND 90 AND "baseLng" BETWEEN -180 AND 180),
  ADD CONSTRAINT vendor_live_range CHECK ("liveLat" BETWEEN -90 AND 90 AND "liveLng" BETWEEN -180 AND 180),
  ADD CONSTRAINT vendor_stationary_base CHECK ("mobility" <> 'STATIONARY' OR "baseLat" IS NOT NULL),
  ADD CONSTRAINT vendor_mobile_open CHECK (
    "mobility" <> 'MOBILE' OR "isOpen" = false
    OR ("shareExpiresAt" IS NOT NULL AND "liveLat" IS NOT NULL)
  );

ALTER TABLE "MenuItem" ADD CONSTRAINT menu_price_range CHECK ("price" >= 0 AND "price" <= 10000000);
ALTER TABLE "VendorSchedule" ADD CONSTRAINT schedule_day CHECK ("dayOfWeek" BETWEEN 0 AND 6);
ALTER TABLE "PreOrder" ADD CONSTRAINT preorder_total CHECK ("totalAmount" >= 0);
ALTER TABLE "PreOrderItem" ADD CONSTRAINT preorder_item_qty CHECK ("quantity" BETWEEN 1 AND 10 AND "priceSnapshot" >= 0);
ALTER TABLE "CommunityThread" ADD CONSTRAINT thread_len CHECK (char_length("content") BETWEEN 1 AND 500);
ALTER TABLE "ThreadReply" ADD CONSTRAINT reply_len CHECK (char_length("content") BETWEEN 1 AND 200);
ALTER TABLE "VerifiedReview"
  ADD CONSTRAINT review_rating CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT review_len CHECK (char_length("content") BETWEEN 1 AND 300);
ALTER TABLE "CrowdsourcedPin"
  ADD CONSTRAINT crowd_range CHECK ("lat" BETWEEN -90 AND 90 AND "lng" BETWEEN -180 AND 180),
  ADD CONSTRAINT crowd_subject CHECK ("vendorId" IS NOT NULL OR "label" IS NOT NULL);

CREATE INDEX vendor_base_geo_idx ON "Vendor" ("baseLat", "baseLng") WHERE "mobility" = 'STATIONARY';
CREATE INDEX vendor_live_geo_idx ON "Vendor" ("liveLat", "liveLng") WHERE "mobility" = 'MOBILE' AND "isOpen";
CREATE INDEX menu_tags_gin_idx ON "MenuItem" USING GIN ("tags");

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX menu_name_trgm_idx ON "MenuItem" USING GIN ("name" gin_trgm_ops);
CREATE INDEX vendor_name_trgm_idx ON "Vendor" USING GIN ("businessName" gin_trgm_ops);
