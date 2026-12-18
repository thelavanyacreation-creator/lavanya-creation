/**
 * Lavanya Creation — Structured Product Catalog
 * Converted from products.txt & Raw Images (100% WebP studio photography)
 * Brand Owned & Operated by Urban Store • https://lavanyacreations.in
 */

const CATALOG_CATEGORIES = [
  { id: "all", label: "All Pieces", thumb: "images/korean-bow-pearl-blush.webp" },
  { id: "necklaces", label: "Necklaces", thumb: "images/love-pendant-studio.webp" },
  { id: "anti-tarnish", label: "Anti-Tarnish Daily Wear", thumb: "images/panda-combo-studio.webp" },
  { id: "earrings", label: "Earrings", thumb: "images/bow-combo-studio.webp" },
  { id: "bangles-rings", label: "Bracelets, Bangles & Rings", thumb: "images/panda-bracelet-closeup.webp" },
  { id: "korean-bows", label: "Korean Hair Bows", thumb: "images/korean-bow-champagne-gold.webp" },
  { id: "hair-clips", label: "Floral Hair Clips", thumb: "images/hair-clip-blush-pink.webp" },
  { id: "traditional-kundan", label: "Traditional / Kundan", thumb: "images/hamper-bridal-trousseau.webp" },
  { id: "oxidized", label: "Oxidized", thumb: "images/korean-bow-smokey-silver.webp" },
  { id: "gift-hampers", label: "Gift Hampers", thumb: "images/hamper-pastel-grace.webp" },
  { id: "gift-addons", label: "Gift Add-Ons", thumb: "images/addon-velvet-box.webp" },
];

const BUDGET_FILTERS = [
  { id: "all", label: "All Budgets" },
  { id: "under-499", label: "Under ₹499", match: (p) => p.price < 500 },
  { id: "under-999", label: "Under ₹999", match: (p) => p.price < 1000 },
  { id: "bridal-luxe", label: "Bridal & Luxe Sets", match: (p) => p.price >= 999 || p.budgetTag === "bridal-luxe" },
];

const PRODUCTS = [
  // =========================================================================
  // NEW FEATURED JEWELLERY & COMBOS (from products.txt #3, #4, #5)
  // =========================================================================
  {
    id: "lc-combo-panda-charm",
    sku: "LC-JC-003",
    name: "Cute Twin-Panda Charm Bracelet & Pendant Combo",
    packInfo: "Combo of 2 • Multi-Color Pastel Bracelet + Rose-Gold Pendant",
    category: "anti-tarnish",
    categories: ["anti-tarnish", "necklaces", "bangles-rings"],
    styleTag: "Anti-Tarnish Daily Wear",
    price: 299,
    mrp: 599,
    rating: 4.9,
    reviews: 82,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/panda-combo-studio.webp",
        alt: "Lavanya Creation Cute Twin-Panda Enamel Charm Pastel Beaded Bracelet and Rose-Gold Pendant Necklace Combo",
      },
      {
        src: "images/panda-bracelet-closeup.webp",
        alt: "Pastel rainbow crystal glass-bead stretch bracelet with twin-panda gold enamel charm close-up",
      },
      {
        src: "images/panda-pendant-closeup.webp",
        alt: "Rose-gold fine chain necklace with adorable twin-panda black and white enamel charm close-up",
      },
      {
        src: "images/panda-combo-model.webp",
        alt: "Model styling the viral Korean Twin-Panda Bracelet and Pendant Combo on peach top",
      },
      {
        src: "images/panda-combo-dimensions.webp",
        alt: "Panda Charm Combo dimensions specification: 22cm necklace chain, 6cm x 5.5cm stretch bracelet, 2cm charm",
      },
    ],
    description:
      "Viral Korean-inspired 2-piece jewellery combo featuring a translucent rainbow pastel crystal-bead bracelet and a dainty rose-gold chain necklace, both accented with glossy gold-trimmed twin panda charms. Hypoallergenic, feather-light, and crafted for joyful everyday gifting.",
    careTips:
      "Wipe with a soft dry jewelry cloth after daily wear. Store flat inside your Lavanya Creation Velvet Pouch away from perfumes, sanitizers, and direct pool/shower water to preserve the rose-gold sheen.",
  },
  {
    id: "lc-pendant-love-script",
    sku: "LC-NK-004",
    name: 'Premium "Love" Heart-Zircon Script Pendant Necklace',
    packInfo: "Pack of 1 • Shiny Silver Anti-Tarnish Adjustable Chain (22.5 cm)",
    category: "necklaces",
    categories: ["necklaces", "anti-tarnish"],
    styleTag: "Anti-Tarnish Daily Wear",
    price: 249,
    mrp: 499,
    rating: 4.9,
    reviews: 94,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/love-pendant-studio.webp",
        alt: "Lavanya Creation Silver Finish Cursive Love Script Pendant Necklace with Pave Crystal Heart on ivory silk",
      },
      {
        src: "images/love-pendant-model.webp",
        alt: "Model wearing the dainty sterling-finish cursive Love Pendant Necklace for everyday elegance",
      },
      {
        src: "images/love-pendant-closeup.webp",
        alt: "Close-up of adjustable lobster clasp chain and zircon crystal heart O lettering",
      },
      {
        src: "images/love-pendant-dimensions.webp",
        alt: "Love Pendant dimensions specification: 22.5 cm chain length and 2.5 cm pendant width",
      },
    ],
    description:
      "A symbol of timeless affection, handcrafted in a mirror-shine sterling-silver tone. Delicate cursive 'love' calligraphy centers around a brilliant-cut cubic zirconia heart, suspended from a skin-safe, feather-light adjustable chain made for effortless desk-to-dinner layering.",
    careTips:
      "Sweat-resistant anti-tarnish alloy plating — avoid spraying body mist directly over the pavé crystals. Wipe lightly with a microfiber tissue and seal inside a zip pouch when not worn.",
  },
  {
    id: "lc-combo-elegant-bow-3in1",
    sku: "LC-CB-005",
    name: "Elegant 3-in-1 Bow Luxury Combo (Necklace + Earrings + Hair Bow)",
    packInfo: "Combo of 3 • Gift-Boxed Black Enamel Bow Set + Pearl-Heart Bow",
    category: "gift-hampers",
    categories: ["gift-hampers", "earrings", "necklaces", "korean-bows"],
    styleTag: "Festive & Gifting",
    price: 249,
    mrp: 549,
    rating: 5.0,
    reviews: 67,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/bow-combo-studio.webp",
        alt: "Lavanya Creation 3-in-1 Elegant Girls Bow Combo featuring Black Enamel Tassel Pendant, Crystal Bow Studs, and Pearl-Heart Hair Bow in pink gift box",
      },
      {
        src: "images/bow-combo-pendant.webp",
        alt: "Macro view of sleek black enamel double-loop bow pendant with shimmering crystal tassel drops on blush suede",
      },
      {
        src: "images/bow-combo-model.webp",
        alt: "Model styled in the 3-in-1 Combo: Crimson pearl-heart hair bow, silver bow crystal drop earrings, and black enamel bow necklace",
      },
      {
        src: "images/bow-combo-box.webp",
        alt: "Ready-to-gift 3-in-1 Girls Combo presentation box with assortment colour bow preview",
      },
    ],
    description:
      "Because every celebration deserves complete elegance: our ready-to-gift 3-in-1 boutique box curates a glossy black-enamel crystal drop bow necklace, matching solitaire-crowned bow stud earrings, and an oversized pearl-and-heart organza hair bow nestled inside blush crinkle paper.",
    careTips:
      "Keep the organza bow flat in the gift box so ribbon tails remain voluminous. Polish the rhodium-finish earrings and necklace gently with dry cotton after evening wear.",
  },

  // =========================================================================
  // FLORAL TULIP CRYSTAL CLAW CLIPS (products.txt #1 — Pack of 2 | ₹349)
  // =========================================================================
  {
    id: "lc-clip-blush-tulip",
    sku: "LC-HC-001",
    name: "Blush Pink Tulip Crystal Claw Hair Clip",
    packInfo: "Pack of 2 • Sculpted Acrylic Flower Design",
    category: "hair-clips",
    categories: ["hair-clips", "anti-tarnish"],
    styleTag: "Floral Daily Wear",
    price: 349,
    mrp: 599,
    rating: 4.9,
    reviews: 58,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-blush-pink.webp",
        alt: "Lavanya Creation Blush Pink Tulip Crystal Claw Hair Clip Pack of 2 studio photography",
      },
      {
        src: "images/hair-clip-pastel-collection.webp",
        alt: "Lavanya Creation Pastel Floral Tulip Hair Clips studio collection view",
      },
    ],
    description:
      "Crystal-clear sculpted acrylic claw clips crowned with frosted pastel blush tulip petals and a high-tension gold-tone spring clasp that holds medium to thick hair effortlessly all day.",
    careTips:
      "Wipe the translucent acrylic claw and matte petals with a slightly damp cloth, then pat dry thoroughly to keep the metallic spring rust-free.",
  },
  {
    id: "lc-clip-pastel-assorted",
    sku: "LC-HC-006",
    name: "Pastel Meadow Tulip Claw Clip Duo (Assorted)",
    packInfo: "Pack of 2 • Stylist-Curated Pastel Mix",
    category: "hair-clips",
    categories: ["hair-clips"],
    styleTag: "Bestseller Duo",
    price: 349,
    mrp: 599,
    rating: 5.0,
    reviews: 71,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-pastel-collection.webp",
        alt: "Lavanya Creation Pastel Meadow Assorted Tulip Flower Hair Clips Pack of 2 flat-lay on travertine",
      },
      {
        src: "images/hair-clip-blush-pink.webp",
        alt: "Blush Pink Tulip Claw Clip detail",
      },
      {
        src: "images/hair-clip-lavender-bloom.webp",
        alt: "Lavender Bloom Tulip Claw Clip detail",
      },
    ],
    description:
      "Can't pick just one floral shade? Our stylists pair two complementary pastel tulip blooms — ideal for elevating both effortless messy buns and festive organza sarees.",
    careTips:
      "Store inside your Lavanya Creation keepsake pouch between wears to maintain crystal clarity and firm clasp tension.",
  },
  {
    id: "lc-clip-lavender-tulip",
    sku: "LC-HC-002",
    name: "Lavender Bloom Tulip Crystal Claw Hair Clip",
    packInfo: "Pack of 2 • Beautiful Flower Design",
    category: "hair-clips",
    categories: ["hair-clips"],
    styleTag: "Pastel Aesthetic",
    price: 349,
    mrp: 599,
    rating: 4.9,
    reviews: 44,
    inStock: true,
    isFeatured: false,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-lavender-bloom.webp",
        alt: "Lavanya Creation Lavender Bloom Flower Design Claw Hair Clip Pack of 2 studio photography",
      },
      {
        src: "images/hair-clip-pastel-collection.webp",
        alt: "Lavanya Creation Floral Tulip Hair Clip pastel assortment",
      },
    ],
    description:
      "Translucent crystal hair claws topped with delicate lilac-lavender tulip florals (Pack of 2). Brings soft cottagecore polish to twisted updos and half-up waves.",
    careTips:
      "Avoid dropping onto hard stone tiles to preserve the crystal-clear resin brilliance. Store dry when travelling.",
  },
  {
    id: "lc-clip-rose-berry-tulip",
    sku: "LC-HC-004",
    name: "Rose Berry Tulip Crystal Claw Hair Clip",
    packInfo: "Pack of 2 • Beautiful Flower Design",
    category: "hair-clips",
    categories: ["hair-clips"],
    styleTag: "Romantic Floral",
    price: 349,
    mrp: 599,
    rating: 4.9,
    reviews: 49,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-rose-berry.webp",
        alt: "Lavanya Creation Rose Berry Pink Tulip Claw Hair Clip Pack of 2 studio photography",
      },
      {
        src: "images/hair-clip-pastel-collection.webp",
        alt: "Pastel Floral Tulip Hair Clips studio assortment",
      },
    ],
    description:
      "Vibrant rose-berry tulip blossoms perched on crystal-clear curved grips (Pack of 2). Adds a radiant pop of romance to date nights and festive pink silk drapes.",
    careTips:
      "Gently wipe with a dry microfiber cloth after use and store away from heavy vanity items.",
  },
  {
    id: "lc-clip-sky-blue-tulip",
    sku: "LC-HC-003",
    name: "Sky Blue Tulip Crystal Claw Hair Clip",
    packInfo: "Pack of 2 • Beautiful Flower Design",
    category: "hair-clips",
    categories: ["hair-clips"],
    styleTag: "Floral Daily Wear",
    price: 349,
    mrp: 599,
    rating: 4.8,
    reviews: 37,
    inStock: true,
    isFeatured: false,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-sky-blue.webp",
        alt: "Lavanya Creation Sky Blue Flower Design Crystal Claw Hair Clip Pack of 2 studio photography",
      },
    ],
    description:
      "Fresh sky-blue matte tulip flower claw clips (Pack of 2). Pairs effortlessly with crisp white chikankari kurtis, denim days, and breezy brunch sundresses.",
    careTips:
      "Keep away from direct hairspray and moisture to preserve the frosted pastel pigment.",
  },
  {
    id: "lc-clip-sunshine-tulip",
    sku: "LC-HC-005",
    name: "Sunshine Yellow Tulip Crystal Claw Hair Clip",
    packInfo: "Pack of 2 • Haldi & Summer Floral Duo",
    category: "hair-clips",
    categories: ["hair-clips", "traditional-kundan"],
    styleTag: "Haldi & Festive",
    price: 349,
    mrp: 599,
    rating: 4.8,
    reviews: 33,
    inStock: true,
    isFeatured: false,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/hair-clip-sunshine-yellow.webp",
        alt: "Lavanya Creation Sunshine Yellow Flower Design Claw Hair Clip Pack of 2 golden-hour photography",
      },
    ],
    description:
      "Cheerful butter-yellow tulip flower claw clips (Pack of 2) crafted for Haldi ceremonies, bright morning pujas, and sun-kissed summer styling.",
    careTips:
      "Keep dry and wipe clean after wear to retain the sparkling clear acrylic luster.",
  },

  // =========================================================================
  // VIRAL KOREAN ORGANZA BOW CLIPS (products.txt #2 — Pack of 3 | ₹299)
  // =========================================================================
  {
    id: "lc-bow-pearl-blush",
    sku: "LC-KB-001",
    name: "Pearl Blush Korean Organza Big Bow Clip",
    packInfo: "Pack of 3 • Viral Korean Oversized Silk-Organza",
    category: "korean-bows",
    categories: ["korean-bows"],
    styleTag: "Viral Korean",
    price: 299,
    mrp: 499,
    rating: 4.9,
    reviews: 64,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/korean-bow-pearl-blush.webp",
        alt: "Lavanya Creation Pearl Blush Pink Viral Korean Organza Big Bow Hair Clip Pack of 3 on ivory travertine",
      },
      {
        src: "images/korean-bow-assorted-collection.webp",
        alt: "Assorted Lavanya Creation Korean Organza Big Bow Hair Clips palette comparison",
      },
    ],
    description:
      "Dreamy shimmer-finish pastel blush oversized Korean organza hair bow clip set (Pack of 3). Feather-light layered volume with anti-slip metal alligator clasps.",
    careTips:
      "Store flat or hanging inside your Lavanya keepsake pouch to maintain crisp multi-layer bow puff. Avoid direct water contact.",
  },
  {
    id: "lc-bow-champagne-gold",
    sku: "LC-KB-002",
    name: "Champagne Gold Korean Organza Big Bow Clip",
    packInfo: "Pack of 3 • Festive Metallic Shimmer",
    category: "korean-bows",
    categories: ["korean-bows", "traditional-kundan"],
    styleTag: "Festive Shimmer",
    price: 299,
    mrp: 499,
    rating: 4.9,
    reviews: 52,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/korean-bow-champagne-gold.webp",
        alt: "Lavanya Creation Champagne Gold Korean Organza Big Bow Hair Clip Pack of 3 editorial studio shot",
      },
      {
        src: "images/hamper-pastel-grace.webp",
        alt: "Champagne Gold Korean Organza Bow curated in signature Lavanya gift box",
      },
    ],
    description:
      "Luminous champagne-gold organza big bow clip set (Pack of 3) woven with subtle metallic threads that catch candlelight beautifully at sangeet and cocktail evenings.",
    careTips:
      "Wipe the alligator clip dry after wear and store flat in a dust-free box away from hair sprays.",
  },
  {
    id: "lc-bow-crimson-ruby",
    sku: "LC-KB-004",
    name: "Crimson Ruby Korean Organza Big Bow Clip",
    packInfo: "Pack of 3 • Festive & Bridal Edition",
    category: "korean-bows",
    categories: ["korean-bows", "traditional-kundan"],
    styleTag: "Festive Bridal",
    price: 299,
    mrp: 499,
    rating: 4.9,
    reviews: 47,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/korean-bow-crimson-ruby.webp",
        alt: "Lavanya Creation Crimson Ruby Red Viral Korean Organza Big Bow Hair Clip Pack of 3",
      },
      {
        src: "images/hamper-bridal-trousseau.webp",
        alt: "Crimson Ruby Bridal Organza Bow featured inside the Royal Trousseau Hamper",
      },
    ],
    description:
      "Statement ruby-red shimmer organza oversized hair bow clip set (Pack of 3). Looks breathtaking pinned above loose curls with Banarasi sarees or red festive suits.",
    careTips:
      "Keep away from dampness and direct sun to protect the deep crimson dye lustre.",
  },
  {
    id: "lc-bow-emerald-teal",
    sku: "LC-KB-003",
    name: "Emerald Sage Korean Organza Big Bow Clip",
    packInfo: "Pack of 3 • Viral Korean Big Size",
    category: "korean-bows",
    categories: ["korean-bows"],
    styleTag: "Korean Luxe",
    price: 299,
    mrp: 499,
    rating: 4.8,
    reviews: 41,
    inStock: true,
    isFeatured: false,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/korean-bow-emerald-teal.webp",
        alt: "Lavanya Creation Emerald Sage Teal Viral Korean Organza Big Bow Hair Clip Pack of 3",
      },
    ],
    description:
      "Iridescent emerald-sage sheer organza Korean bow clip set (Pack of 3) with graceful flowing tails — effortlessly pairs with Mehendi outfits and indo-western silhouettes.",
    careTips:
      "Avoid crushing the folds under heavy luggage; store flat in its box.",
  },
  {
    id: "lc-bow-smokey-silver",
    sku: "LC-KB-005",
    name: "Smokey Silver Korean Organza Big Bow Clip",
    packInfo: "Pack of 3 • Modern Minimal Metallic",
    category: "korean-bows",
    categories: ["korean-bows", "oxidized"],
    styleTag: "Oxidized & Boho Pair",
    price: 299,
    mrp: 499,
    rating: 4.8,
    reviews: 39,
    inStock: true,
    isFeatured: false,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: true,
    images: [
      {
        src: "images/korean-bow-smokey-silver.webp",
        alt: "Lavanya Creation Smokey Silver Pewter Viral Korean Organza Big Bow Hair Clip Pack of 3",
      },
    ],
    description:
      "Chic pewter-silver metallic organza big bow clip set (Pack of 3) designed specifically to complement oxidized silver jhumkas, monochrome kurtis, and modern workwear.",
    careTips:
      "Keep dry after use and store neatly in your keepsake sleeve.",
  },

  // =========================================================================
  // MYSTERY BOX & CURATED LUXURY GIFT HAMPERS
  // =========================================================================
  {
    id: "lc-mystery-sparkle-box",
    sku: "LC-MB-001",
    name: "Lavanya Sparkle Surprise Mystery Box ✨",
    packInfo: "Curated Surprise of 3+ Bestsellers (Guaranteed Value ₹999+)",
    category: "gift-hampers",
    categories: ["gift-hampers"],
    styleTag: "Mystery Box ✨",
    price: 499,
    mrp: 999,
    rating: 5.0,
    reviews: 56,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: true,
    giftBoxEligible: false,
    images: [
      {
        src: "images/mystery-box-studio.webp",
        alt: "Lavanya Creation Deep Plum & Rose-Gold Magnetic Sparkle Surprise Mystery Jewellery Box",
      },
      {
        src: "images/hamper-pastel-grace.webp",
        alt: "Sample reveal of luxury hair couture & jewellery items inside Lavanya Mystery Box",
      },
    ],
    description:
      "Experience the thrill of unboxing curated Kolkata luxury! Every sealed deep-plum magnetic Mystery Box holds a handpicked mix of 3+ pieces — combining anti-tarnish pendants/bracelets, viral Korean organza bows, or crystal tulip claw clips guaranteed worth over ₹999.",
    careTips:
      "Each surprise jewel comes individually pouch-packed inside your magnetic keepsake box. Keep the rigid box to organize your collection at home!",
  },
  {
    id: "lc-hamper-pastel-grace",
    sku: "LC-GH-001",
    name: "Lavanya Pastel Grace Signature Gift Box",
    packInfo: "Includes 1 Tulip Clip Pack (2 pcs) + 2 Korean Bow Packs (6 pcs)",
    category: "gift-hampers",
    categories: ["gift-hampers", "hair-clips", "korean-bows"],
    styleTag: "Gift-Ready Box",
    budgetTag: "under-999",
    price: 799,
    mrp: 1597,
    rating: 5.0,
    reviews: 34,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/hamper-pastel-grace.webp",
        alt: "Lavanya Creation Pastel Grace Signature Deep-Plum Gift Box with Korean Organza Bows and Blush Tulip Clips",
      },
      {
        src: "images/korean-bow-pearl-blush.webp",
        alt: "Pearl Blush Korean Organza Big Bow included inside Lavanya Pastel Grace Gift Box",
      },
      {
        src: "images/hair-clip-blush-pink.webp",
        alt: "Blush Pink Tulip Claw Clips included inside Lavanya Pastel Grace Gift Box",
      },
    ],
    description:
      "Gift-wrapped luxury hamper combining our viral Pearl Blush & Champagne Korean Bows with Pastel Tulip Claw Clips in a ribbon-tied keepsake box.",
    careTips:
      "Store pieces inside the velvet-lined tray after wearing to keep bows airy and crystal clips spotless.",
  },
  {
    id: "lc-hamper-bridal-trousseau",
    sku: "LC-GH-002",
    name: "Royal Trousseau Bridal & Festive Luxe Hamper",
    packInfo: "4-Pack Grand Edition (10 Pieces) + Keepsake Box",
    category: "gift-hampers",
    categories: ["gift-hampers", "traditional-kundan", "korean-bows", "hair-clips"],
    styleTag: "Bridal & Luxe",
    budgetTag: "bridal-luxe",
    price: 1149,
    mrp: 2196,
    rating: 5.0,
    reviews: 28,
    inStock: true,
    isFeatured: true,
    isAddOn: false,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/hamper-bridal-trousseau.webp",
        alt: "Lavanya Creation Royal Trousseau Bridal & Festive Luxe Gift Hamper 4-Pack Edition",
      },
      {
        src: "images/korean-bow-crimson-ruby.webp",
        alt: "Crimson Ruby Bridal Korean Bow included inside Trousseau Hamper",
      },
      {
        src: "images/hair-clip-sunshine-yellow.webp",
        alt: "Haldi Sunshine Yellow Tulip Claw Clips included inside Trousseau Hamper",
      },
    ],
    description:
      "Our grandest trousseau edition uniting Haldi-to-Reception hair couture (2 packs of Tulip Claw Clips + 2 packs of Festive Shimmer Bows) in luxury Urban Store presentation packaging.",
    careTips:
      "Separate bows from claws in the dual trays so organza pleats stay uncrushed during wedding travel.",
  },

  // =========================================================================
  // HAMPER ADD-ONS UNDER ₹99 (isAddOn: true)
  // =========================================================================
  {
    id: "lc-addon-velvet-box",
    sku: "LC-AD-001",
    name: "Signature Deep-Plum Velvet Keepsake Box",
    packInfo: "Luxury Ribbon-Tied Jewellery & Gift Wrap Box",
    category: "gift-addons",
    categories: ["gift-addons", "gift-hampers"],
    styleTag: "Gift Add-On",
    price: 49,
    mrp: 99,
    rating: 4.9,
    reviews: 112,
    inStock: true,
    isFeatured: false,
    isAddOn: true,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/addon-velvet-box.webp",
        alt: "Lavanya Creation Deep Plum Plush Velvet Jewellery Keepsake Box with Champagne Rose-Gold Ribbon",
      },
    ],
    description:
      "Upgrade any order into an unforgettable gift with our plush plum velvet jewellery keepsake box wrapped in signature champagne rose-gold satin ribbon.",
    careTips:
      "Dust the velvet exterior gently with a dry lint brush to keep the plush pile spotless.",
  },
  {
    id: "lc-addon-greeting-card",
    sku: "LC-AD-002",
    name: "Wax-Sealed Calligraphy Gift Note Card",
    packInfo: "Ivory Textured Card + Plum Wax-Sealed Envelope",
    category: "gift-addons",
    categories: ["gift-addons"],
    styleTag: "Gift Add-On",
    price: 29,
    mrp: 59,
    rating: 5.0,
    reviews: 76,
    inStock: true,
    isFeatured: false,
    isAddOn: true,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/addon-greeting-card.webp",
        alt: "Lavanya Creation Heavyweight Ivory Cotton Greeting Card with Plum Wax-Sealed Envelope",
      },
    ],
    description:
      "A thick cotton-textured keepsake card sealed inside a plum envelope with a floral burgundy wax seal. Add your personal message at checkout and our Kolkata studio will handwrite it with gold ink.",
    careTips:
      "Leave your recipient's message inside the checkout landmark/notes box or message us on WhatsApp after ordering.",
  },
  {
    id: "lc-addon-truffle-duo",
    sku: "LC-AD-003",
    name: "Golden Hazelnut Chocolate Truffle Favor Pouch",
    packInfo: "2 Artisanal Gold-Foil Chocolates in Pleated Silk Pouch",
    category: "gift-addons",
    categories: ["gift-addons"],
    styleTag: "Sweet Gift Add-On",
    price: 89,
    mrp: 149,
    rating: 4.9,
    reviews: 43,
    inStock: true,
    isFeatured: false,
    isAddOn: true,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/addon-truffle-duo.webp",
        alt: "Two Golden-Foil Hazelnut Chocolate Truffles inside Mini Champagne Silk Gift Pouch",
      },
    ],
    description:
      "Sweeten your jewellery gift with two rich golden-foil hazelnut chocolate truffles nestled inside a reusable pleated rose-peach satin favor pouch.",
    careTips:
      "Repurpose the pleated champagne satin pouch afterwards to carry dainty rings or earrings in your handbag!",
  },
  {
    id: "lc-addon-mini-tulip",
    sku: "LC-AD-004",
    name: "Single Blush Tulip Crystal Claw Clip",
    packInfo: "Pack of 1 • Pocket-Friendly Gift Box Filler",
    category: "gift-addons",
    categories: ["gift-addons", "hair-clips"],
    styleTag: "Under ₹99 Filler",
    price: 99,
    mrp: 179,
    rating: 4.9,
    reviews: 61,
    inStock: true,
    isFeatured: false,
    isAddOn: true,
    isMysteryBox: false,
    giftBoxEligible: false,
    images: [
      {
        src: "images/hair-clip-blush-pink.webp",
        alt: "Single Blush Pink Tulip Crystal Claw Hair Clip Gift Box Filler Under 99",
      },
    ],
    description:
      "One individual Blush Pink Tulip Crystal Claw Clip — ideal as a stocking stuffer, bridesmaid favor, or under-₹99 finishing touch to any custom gift hamper.",
    careTips:
      "Wipe dry with a soft cloth after damp hair styling to preserve crystal transparency.",
  },
];

// Export globally
window.CATALOG_CATEGORIES = CATALOG_CATEGORIES;
window.BUDGET_FILTERS = BUDGET_FILTERS;
window.PRODUCTS = PRODUCTS;
