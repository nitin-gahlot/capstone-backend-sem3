import mongoose from 'mongoose';
import { slugify } from '../utils/helpers.js';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [40, 'Category name must be at most 40 characters'],
    },
    slug: { type: String, unique: true, index: true },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    image: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.pre('validate', function () {
  if (this.isModified('name')) this.slug = slugify(this.name);
});

export default mongoose.model('Category', categorySchema);
