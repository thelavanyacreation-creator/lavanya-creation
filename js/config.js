/**
 * Lavanya Creation — Central Store Configuration
 * Domain: https://lavanyacreations.in
 * Owned, operated, and legally billed by Urban Store.
 *
 * Plug in your exact WhatsApp number, UPI ID, Razorpay link/key, GST number,
 * Meta Pixel ID, and Web3Forms Access Key here in one place.
 */

const STORE_NAME = "Lavanya Creation";
const TAGLINE = "Where Art Meets Elegance";
const LEGAL_ENTITY = "Urban Store";
const GST_NUMBER = ""; // Optional: enter GSTIN when registered
const BILLING_NOTICE = "Lavanya Creation is a brand owned, operated, and legally billed by Urban Store.";
const DOMAIN = "https://lavanyacreations.in";
const EMAIL = "thelavanyacreation@gmail.com";
const INSTAGRAM = "@official_lavanya_creation";
const INSTAGRAM_URL = "https://instagram.com/official_lavanya_creation";
const LOCATION = "Kolkata, West Bengal, India";
const WHATSAPP_NUMBER = "918910297699"; // Official Lavanya Creation / Urban Store WhatsApp Number
const UPI_ID = "8910297699@slc";      // Official Urban Store / Lavanya Creation UPI VPA
const RAZORPAY_PAYMENT_LINK = "";     // Optional Razorpay Payment Link or Key ID (rzp_live_...)
const META_PIXEL_ID = "";             // Optional Meta Pixel ID (auto-loads pixel when non-empty)
const WEB3FORMS_ACCESS_KEY = "";      // Optional Web3Forms key from https://web3forms.com/
const GIFT_WRAP_FEE = 49;

const COUPONS = {
  WELCOME10: {
    code: "WELCOME10",
    type: "percent",
    value: 10,
    label: "10% Off First Order",
  },
};

// Expose unified global config consumed across all pages & modules
window.STORE_CONFIG = {
  STORE_NAME,
  TAGLINE,
  LEGAL_ENTITY,
  GST_NUMBER,
  BILLING_NOTICE,
  DOMAIN,
  EMAIL,
  INSTAGRAM,
  INSTAGRAM_URL,
  LOCATION,
  WHATSAPP_NUMBER,
  UPI_ID,
  RAZORPAY_PAYMENT_LINK,
  META_PIXEL_ID,
  WEB3FORMS_ACCESS_KEY,
  GIFT_WRAP_FEE,
  COUPONS,

  // Normalized convenience aliases used by checkout & UI templates
  brandName: STORE_NAME,
  storeName: STORE_NAME,
  tagline: TAGLINE,
  legalEntity: LEGAL_ENTITY,
  gstNumber: GST_NUMBER,
  billingNotice: BILLING_NOTICE,
  siteUrl: DOMAIN,
  email: EMAIL,
  instagramHandle: INSTAGRAM,
  instagramUrl: INSTAGRAM_URL,
  city: LOCATION,
  whatsappNumber: WHATSAPP_NUMBER,
  upiId: UPI_ID,
  upiPayeeName: `${STORE_NAME} (${LEGAL_ENTITY})`,
  razorpayPaymentLink: RAZORPAY_PAYMENT_LINK,
  razorpayKey: RAZORPAY_PAYMENT_LINK.startsWith("rzp_") ? RAZORPAY_PAYMENT_LINK : "",
  metaPixelId: META_PIXEL_ID,
  web3formsKey: WEB3FORMS_ACCESS_KEY,
  giftWrapFee: GIFT_WRAP_FEE,
  giftBoxSize: 3,
  giftBoxDiscountPercent: 10,
  currencySymbol: "₹",
  currencyCode: "INR",
  freeShipping: true,
  shippingCost: 0,
  coupons: COUPONS,
  cartStorageKey: "lavanya_creation_cart_v1",
  wishlistStorageKey: "lavanya_creation_wishlist_v1",
  lastOrderKey: "lavanya_last_order_v1",
  ordersHistoryKey: "lavanya_orders_history_v1",
  attributionKey: "lavanya_attribution_v1",
};
