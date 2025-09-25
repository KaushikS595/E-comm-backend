// controllers/productController.js
const Product = require("../models/Product");
const mongoose = require("mongoose");

/**
 * Helper: build search filter from query params
 * Supports: q (full text-like across title/description/brand/category),
 *           category, minPrice, maxPrice, brand
 */
const buildFilter = (query) => {
  const filter = {};
  if (query.category) {
    filter.category = query.category;
  }
  if (query.brand) {
    filter.brand = query.brand;
  }
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }
  if (query.q) {
    // simple case-insensitive partial match across multiple fields
    const q = query.q;
    const regex = { $regex: q, $options: "i" };
    filter.$or = [
      { title: regex },
      { description: regex },
      { brand: regex },
      { category: regex },
    ];
  }
  return filter;
};

/**
 * GET /api/products
 * Query params supported:
 *   - limit (default 30)
 *   - skip (default 0)
 *   - sort (e.g. price, -rating)
 *   - select (comma separated fields)
 *   - q (search)
 *   - category
 *   - brand
 *   - minPrice, maxPrice
 *
 * Response shape: { products: [...], total, skip, limit }
 */
exports.getProducts = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 30, 100); // avoid huge requests
  const skip = Number(req.query.skip) || 0;
  const sortParam = req.query.sort || "-id"; // default sort by id descending
  const selectParam = req.query.select
    ? req.query.select.split(",").join(" ")
    : null;

  const filter = buildFilter(req.query);

  // Build mongoose query
  let query = Product.find(filter);

  if (selectParam) query = query.select(selectParam);
  query = query.sort(sortParam).skip(skip).limit(limit);

  const [products, total] = await Promise.all([
    query.exec(),
    Product.countDocuments(filter).exec(),
  ]);

  res.json({
    products,
    total,
    skip,
    limit,
  });
};

/**
 * GET /api/products/:id
 * Accepts numeric id (our seeded id) or Mongo _id
 */
exports.getProduct = async (req, res) => {
  const idParam = req.params.id;
  let product = null;

  if (/^\d+$/.test(idParam)) {
    // numeric id
    product = await Product.findOne({ id: Number(idParam) });
  } else if (mongoose.Types.ObjectId.isValid(idParam)) {
    product = await Product.findById(idParam);
  }

  if (!product) return res.status(404).json({ message: "Product not found" });

  res.json(product);
};

/**
 * POST /api/products
 * Admin-only (protected)
 */
exports.createProduct = async (req, res) => {
  // Expect client to send full product object including numeric id
  const payload = req.body;

  // Simple validation: ensure numeric 'id' exists
  if (typeof payload.id !== "number") {
    return res
      .status(400)
      .json({ message: "'id' (numeric) is required in request body" });
  }

  // Prevent duplicate numeric id
  const exists = await Product.findOne({ id: payload.id });
  if (exists) {
    return res
      .status(400)
      .json({ message: `Product with id ${payload.id} already exists` });
  }

  const product = await Product.create(payload);
  res.status(201).json(product);
};

/**
 * PUT /api/products/:id
 * Admin-only
 * Accepts numeric id or Mongo _id in URL.
 * Note: client can send any subset of fields to update.
 */
exports.updateProduct = async (req, res) => {
  const idParam = req.params.id;
  let product = null;

  if (/^\d+$/.test(idParam)) {
    product = await Product.findOneAndUpdate(
      { id: Number(idParam) },
      req.body,
      { new: true, runValidators: true }
    );
  } else if (mongoose.Types.ObjectId.isValid(idParam)) {
    product = await Product.findByIdAndUpdate(idParam, req.body, {
      new: true,
      runValidators: true,
    });
  }

  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
};

/**
 * DELETE /api/products/:id
 * Admin-only
 */
exports.deleteProduct = async (req, res) => {
  const idParam = req.params.id;
  let product = null;

  if (/^\d+$/.test(idParam)) {
    product = await Product.findOneAndDelete({ id: Number(idParam) });
  } else if (mongoose.Types.ObjectId.isValid(idParam)) {
    product = await Product.findByIdAndDelete(idParam);
  }

  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product removed" });
};

/**
 * GET /api/products/categories
 * Returns array of distinct categories
 */
exports.getCategories = async (req, res) => {
  const cats = await Product.distinct("category");
  res.json(cats);
};

/**
 * GET /api/products/category/:category
 * Returns products in a category (supports skip/limit)
 */
exports.getProductsByCategory = async (req, res) => {
  const category = req.params.category;
  const limit = Math.min(Number(req.query.limit) || 30, 100);
  const skip = Number(req.query.skip) || 0;

  const [products, total] = await Promise.all([
    Product.find({ category }).sort("-id").skip(skip).limit(limit).exec(),
    Product.countDocuments({ category }).exec(),
  ]);

  res.json({ products, total, skip, limit });
};

/**
 * GET /api/products/search?q=...
 * Simple alias to /api/products?q=...
 */
exports.searchProducts = async (req, res) => {
  // reuse getProducts logic by building query object
  // We simply call getProducts with modified req.query.q present.
  req.query.q = req.query.q || "";
  return exports.getProducts(req, res);
};
