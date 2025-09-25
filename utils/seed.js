// utils/seed.js
require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');

const DUMMYJSON_URL = 'https://dummyjson.com/products?limit=1000';

async function fetchDummyProducts() {
  // Node 18+ has global fetch. If you get an error, install node-fetch and uncomment import.
  // const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));
  const res = await fetch(DUMMYJSON_URL);
  if (!res.ok) throw new Error(`Failed to fetch dummyjson products: ${res.status}`);
  const json = await res.json();
  return json.products || [];
}

const seed = async () => {
  try {
    console.log('Connecting to DB...');
    await connectDB(process.env.MONGO_URI);
    console.log('Connected. Fetching dummyjson products...');

    const products = await fetchDummyProducts();
    if (!Array.isArray(products) || products.length === 0) {
      console.log('No products fetched from dummyjson. Exiting.');
      process.exit(1);
    }

    console.log(`Fetched ${products.length} products. Replacing existing products in DB...`);

    // delete existing products (be careful!)
    await Product.deleteMany({});

    // Ensure the product shape matches your Product model
    // Dummyjson products already have id, title, description, price, discountPercentage,
    // rating, stock, brand, category, thumbnail, images, etc.
    // We'll just insert them mostly as-is.
    const mapped = products.map(p => ({
      id: Number(p.id),
      title: p.title ?? '',
      description: p.description ?? '',
      price: Number(p.price ?? 0),
      discountPercentage: Number(p.discountPercentage ?? 0),
      rating: Number(p.rating ?? 0),
      stock: Number(p.stock ?? 0),
      brand: p.brand ?? '',
      category: p.category ?? '',
      thumbnail: p.thumbnail ?? (p.images && p.images[0]) ?? '',
      images: Array.isArray(p.images) ? p.images : [],
    }));

    await Product.insertMany(mapped);
    console.log('Products inserted successfully.');

    // create admin user if not exists
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin1234';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
      });
      console.log('Admin user created:', adminEmail);
    } else {
      console.log('Admin user already exists:', adminEmail);
    }

    console.log('Seed finished. Bye.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();

