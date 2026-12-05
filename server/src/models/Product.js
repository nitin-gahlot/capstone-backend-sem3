import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "Size"
    options: {
      type: [{ type: String, trim: true }],
      validate: [(v) => v.length > 0, 'Each variant needs at least one option'],
    }, // e.g. ["S", "M", "L"]
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [3, 'Product name must be at least 3 characters'],
      maxlength: [120, 'Product name must be at most 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description is too long'],
    },
    brand: { type: String, trim: true, maxlength: 60, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be at least 1'] },
    mrp: { type: Number, min: [0, 'MRP cannot be negative'] }, // original price, shown struck through
    images: {
      type: [{ type: String, trim: true }],
      validate: [(v) => v.length > 0, 'At least one image is required'],
    },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'] },
    stock: {
      type: Number,
      required: [true, 'Stock is required'],
      min: [0, 'Stock cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Stock must be a whole number' },
    },
    variants: { type: [variantSchema], default: [] },
    status: { type: String, enum: ['active', 'draft'], default: 'active' },
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, status: 1 });
productSchema.index({ price: 1 });

export default mongoose.model('Product', productSchema);
