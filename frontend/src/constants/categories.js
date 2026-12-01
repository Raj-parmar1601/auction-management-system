export const CATEGORY_STRUCTURE = {
  Electronics: [
    'Laptops',
    'Mobile Phones',
    'Tablets',
    'Cameras',
    'Televisions',
    'Audio',
    'Gaming Consoles',
    'Computer Accessories',
    'Wearable Technology',
    'Other Electronics',
  ],
  Vehicles: [
    'Cars',
    'Motorcycles',
    'Scooters',
    'Bicycles',
    'Commercial Vehicles',
    'Electric Vehicles',
    'Auto Parts',
    'Other Vehicles',
  ],
  Furniture: [
    'Sofas',
    'Chairs',
    'Tables',
    'Beds',
    'Cabinets',
    'Desks',
    'Dining Furniture',
    'Outdoor Furniture',
    'Office Furniture',
    'Other Furniture',
  ],
  Fashion: [
    "Men's Clothing",
    "Women's Clothing",
    "Kids' Clothing",
    'Shoes',
    'Bags',
    'Watches',
    'Jewelry',
    'Accessories',
    'Other Fashion',
  ],
  Collectibles: [
    'Coins',
    'Stamps',
    'Vintage Items',
    'Antiques',
    'Memorabilia',
    'Art',
    'Toys',
    'Trading Cards',
    'Other Collectibles',
  ],
  Books: [
    'Fiction',
    'Non-Fiction',
    'Academic',
    'Competitive Exams',
    "Children's Books",
    'Comics',
    'Magazines',
    'Rare Books',
    'Other Books',
  ],
  Sports: [
    'Cricket',
    'Football',
    'Tennis',
    'Basketball',
    'Fitness Equipment',
    'Sports Shoes',
    'Sportswear',
    'Collectible Sports Items',
    'Other Sports',
  ],
  'Home & Garden': [
    'Kitchen',
    'Home Decor',
    'Appliances',
    'Garden Tools',
    'Gardening',
    'Lighting',
    'Storage',
    'Bathroom',
    'Home Improvement',
    'Other Home & Garden',
  ],
  Other: [
    'Musical Instruments',
    'Industrial Equipment',
    'Office Supplies',
    'Pet Supplies',
    'Handmade Items',
    'Services',
    'Miscellaneous',
    'Other',
  ],
};

export const CATEGORIES = Object.keys(CATEGORY_STRUCTURE);

// Auction-specific permitted categories for Seller (all valid product categories)
export const AUCTION_CATEGORIES = [
  'Electronics',
  'Vehicles',
  'Furniture',
  'Fashion',
  'Collectibles',
  'Books',
  'Sports',
  'Home & Garden',
  'Other',
];

export const AUCTION_CATEGORY_STRUCTURE = AUCTION_CATEGORIES.reduce((acc, cat) => {
  if (CATEGORY_STRUCTURE[cat]) {
    acc[cat] = CATEGORY_STRUCTURE[cat];
  }
  return acc;
}, {});

// Buyer Auction permitted categories (5 allowed categories)
export const BUYER_AUCTION_CATEGORIES = [
  'Electronics',
  'Vehicles',
  'Collectibles',
  'Books',
  'Other',
];

export const BUYER_AUCTION_CATEGORY_STRUCTURE = BUYER_AUCTION_CATEGORIES.reduce((acc, cat) => {
  if (CATEGORY_STRUCTURE[cat]) {
    acc[cat] = CATEGORY_STRUCTURE[cat];
  }
  return acc;
}, {});

// Marketplace-specific allowed categories (5 allowed categories)
export const MARKETPLACE_CATEGORIES = [
  'Electronics',
  'Vehicles',
  'Collectibles',
  'Books',
  'Other',
];

export const MARKETPLACE_CATEGORY_STRUCTURE = MARKETPLACE_CATEGORIES.reduce((acc, cat) => {
  if (CATEGORY_STRUCTURE[cat]) {
    acc[cat] = CATEGORY_STRUCTURE[cat];
  }
  return acc;
}, {});
