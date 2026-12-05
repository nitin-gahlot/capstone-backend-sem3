// Demo data for the seed script. All people, addresses and phone numbers are fictional.
const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

export const users = [
  { name: 'Store Admin', email: 'admin@shopnest.dev', password: 'Admin@123', role: 'admin' },
  { name: 'Aarav Sharma', email: 'customer@shopnest.dev', password: 'Customer@123', role: 'customer', phone: '9876543210' },
  { name: 'Priya Verma', email: 'priya@shopnest.dev', password: 'Customer@123', role: 'customer', phone: '9123456780' },
];

export const addresses = {
  'customer@shopnest.dev': [
    { fullName: 'Aarav Sharma', phone: '9876543210', line1: '221 Demo Residency, MG Road', line2: 'Near City Mall', city: 'Jaipur', state: 'Rajasthan', postalCode: '302001', isDefault: true },
    { fullName: 'Aarav Sharma', phone: '9876543210', line1: 'Block C, Sample Tech Park', line2: '4th Floor', city: 'Bengaluru', state: 'Karnataka', postalCode: '560103' },
  ],
  'priya@shopnest.dev': [
    { fullName: 'Priya Verma', phone: '9123456780', line1: '12 Example Lane, Sector 15', city: 'Gurugram', state: 'Haryana', postalCode: '122001', isDefault: true },
  ],
};

export const categories = [
  { name: 'Electronics', description: 'Headphones, wearables, cameras and more.', image: img('1505740420928-5e560c06d30e') },
  { name: 'Fashion', description: 'Everyday clothing, footwear and accessories.', image: img('1521572163474-6864f9cf17ab') },
  { name: 'Home & Kitchen', description: 'Make your space feel like home.', image: img('1514228742587-6b1558fcca3d') },
  { name: 'Books', description: 'Stories, skills and stationery.', image: img('1512820790803-83ca734da794') },
  { name: 'Sports & Fitness', description: 'Gear for workouts and the outdoors.', image: img('1544367567-0f2fcb009e0b') },
  { name: 'Beauty', description: 'Skincare, fragrance and self-care.', image: img('1556228578-8c89e6adf883') },
];

// category is the category name; the seed script swaps it for the id.
export const products = [
  // Electronics
  { name: 'Aurora Wireless Noise-Cancelling Headphones', brand: 'Aurora', category: 'Electronics', price: 4999, mrp: 7999, stock: 25, featured: true, images: [img('1505740420928-5e560c06d30e')], variants: [{ name: 'Color', options: ['Black', 'Silver'] }], description: 'Over-ear headphones with active noise cancellation, 30-hour battery life, fast charging and plush memory-foam ear cushions for all-day comfort.' },
  { name: 'Pulse Smart Fitness Watch', brand: 'Pulse', category: 'Electronics', price: 3499, mrp: 5999, stock: 40, featured: true, images: [img('1546868871-7041f2a55e12')], variants: [{ name: 'Strap', options: ['Black', 'Blue', 'Pink'] }], description: 'Track heart rate, sleep, steps and 20+ workout modes. AMOLED display, 7-day battery and water resistance up to 50m.' },
  { name: 'Lumen Mirrorless Camera Kit', brand: 'Lumen', category: 'Electronics', price: 45999, mrp: 52999, stock: 6, images: [img('1526170375885-4d8ecf77b99f')], description: '24MP mirrorless camera with a 15–45mm kit lens, 4K video, in-body stabilisation and Wi-Fi transfer to your phone.' },
  { name: 'Nimbus 14 Ultrabook Laptop', brand: 'Nimbus', category: 'Electronics', price: 64999, mrp: 74999, stock: 4, images: [img('1517336714731-489689fd1ca8')], variants: [{ name: 'Memory', options: ['16GB', '32GB'] }], description: 'Thin and light 14-inch laptop with an all-day battery, 512GB SSD, backlit keyboard and a crisp 2.8K display.' },

  // Fashion
  { name: 'Essential Cotton Crew T-Shirt', brand: 'Threadline', category: 'Fashion', price: 499, mrp: 899, stock: 120, featured: true, images: [img('1521572163474-6864f9cf17ab')], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }], description: '100% combed cotton, pre-shrunk and breathable. A clean everyday tee that keeps its shape wash after wash.' },
  { name: 'Velocity Running Sneakers', brand: 'Stride', category: 'Fashion', price: 2799, mrp: 3999, stock: 35, featured: true, images: [img('1542291026-7eec264c27ff')], variants: [{ name: 'Size', options: ['UK 7', 'UK 8', 'UK 9', 'UK 10'] }], description: 'Lightweight mesh upper, responsive foam midsole and a grippy rubber outsole for daily runs and gym sessions.' },
  { name: 'Slim Fit Stretch Denim Jeans', brand: 'Threadline', category: 'Fashion', price: 1599, mrp: 2499, stock: 50, images: [img('1542272604-787c3835535d')], variants: [{ name: 'Waist', options: ['30', '32', '34', '36'] }], description: 'Mid-rise slim fit jeans in a soft stretch denim that moves with you. Classic five-pocket styling.' },
  { name: 'Classic Aviator Sunglasses', brand: 'Solaris', category: 'Fashion', price: 1299, mrp: 1999, stock: 3, images: [img('1572635196237-14b3f281503f')], description: 'Polarised UV400 lenses in a lightweight metal frame. Comes with a hard case and cleaning cloth.' },
  { name: 'Everyday Fleece Hoodie', brand: 'Threadline', category: 'Fashion', price: 1499, mrp: 2199, stock: 0, images: [img('1556821840-3a63f95609a7')], variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }], description: 'Brushed fleece hoodie with a roomy kangaroo pocket and ribbed cuffs. Currently out of stock (demo).' },

  // Home & Kitchen
  { name: 'Stoneware Coffee Mug Set (4 pcs)', brand: 'Hearth', category: 'Home & Kitchen', price: 899, mrp: 1299, stock: 30, featured: true, images: [img('1514228742587-6b1558fcca3d')], description: 'Four 350ml handcrafted stoneware mugs. Microwave and dishwasher safe, with a matte glaze finish.' },
  { name: 'Pour-Over Coffee Brewing Kit', brand: 'Hearth', category: 'Home & Kitchen', price: 1899, mrp: 2499, stock: 15, images: [img('1495474472287-4d71bcdd2085')], description: 'Glass carafe, stainless steel dripper and reusable filter for a smooth, rich cup of pour-over coffee.' },
  { name: 'Potted Indoor Snake Plant', brand: 'GreenNest', category: 'Home & Kitchen', price: 649, stock: 20, images: [img('1485955900006-10f4d324d411')], description: 'Low-maintenance air-purifying plant in a ceramic pot. Thrives in low light and needs water only every two weeks.' },

  // Books
  { name: 'The Pragmatic Builder (Paperback)', brand: 'Inkwell Press', category: 'Books', price: 549, mrp: 699, stock: 60, images: [img('1544947950-fa07a98d237f')], description: 'A practical guide to building software that lasts — clear thinking, small steps and habits that scale. (Fictional demo title.)' },
  { name: 'Classic Fiction Collection (Set of 5)', brand: 'Inkwell Press', category: 'Books', price: 1199, mrp: 1599, stock: 18, featured: true, images: [img('1512820790803-83ca734da794')], description: 'Five timeless novels in a matching paperback box set. A perfect gift for readers of every age.' },
  { name: 'Dotted Hardcover Journal A5', brand: 'Papercraft', category: 'Books', price: 349, stock: 80, images: [img('1531346878377-a5be20888e57')], variants: [{ name: 'Cover', options: ['Black', 'Olive', 'Tan'] }], description: '192 pages of 100gsm dotted paper, lay-flat binding, ribbon marker and an elastic closure.' },

  // Sports & Fitness
  { name: 'Grip Pro Yoga Mat 6mm', brand: 'FlexFit', category: 'Sports & Fitness', price: 999, mrp: 1499, stock: 45, featured: true, images: [img('1544367567-0f2fcb009e0b')], variants: [{ name: 'Color', options: ['Purple', 'Teal', 'Grey'] }], description: 'Non-slip, extra-cushioned 6mm TPE mat with alignment lines and a carry strap. Free of PVC and latex.' },
  { name: 'Adjustable Dumbbell Pair (2–10 kg)', brand: 'IronCore', category: 'Sports & Fitness', price: 5499, mrp: 6999, stock: 8, images: [img('1517836357463-d25dfeac3438')], description: 'Space-saving adjustable dumbbells with quick-lock plates. Replace a full rack in your home gym.' },
  { name: 'Insulated Steel Water Bottle 1L', brand: 'FlexFit', category: 'Sports & Fitness', price: 799, mrp: 1099, stock: 70, images: [img('1602143407151-7111542de6e8')], description: 'Double-wall vacuum insulation keeps drinks cold for 24 hours or hot for 12. Leak-proof lid.' },

  // Beauty
  { name: 'Hydra Glow Face Serum 30ml', brand: 'Petal', category: 'Beauty', price: 699, mrp: 999, stock: 55, featured: true, images: [img('1620916566398-39f1143ab7be')], description: 'Lightweight serum with hyaluronic acid and niacinamide for plump, hydrated and even-toned skin.' },
  { name: 'Amber Noir Eau de Parfum 50ml', brand: 'Maison Lune', category: 'Beauty', price: 2499, mrp: 3299, stock: 12, images: [img('1541643600914-78b084683601')], description: 'A warm, long-lasting fragrance with notes of amber, vanilla and sandalwood.' },
  { name: 'Daily Skincare Essentials Kit', brand: 'Petal', category: 'Beauty', price: 1599, mrp: 2199, stock: 2, images: [img('1556228578-8c89e6adf883')], description: 'Cleanser, toner and moisturiser in travel-friendly sizes. Suitable for all skin types.' },
  { name: 'Velvet Matte Lipstick', brand: 'Petal', category: 'Beauty', price: 449, stock: 0, status: 'draft', images: [img('1586495777744-4413f21062fa')], variants: [{ name: 'Shade', options: ['Ruby', 'Nude', 'Berry'] }], description: 'Long-wear matte lipstick with a comfortable, non-drying formula. Draft product (not visible to customers).' },
];
