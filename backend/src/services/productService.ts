import { Types } from 'mongoose';
import { Product, IProduct } from '../models/Product';
import { ProductVariant, IProductVariant } from '../models/ProductVariant';
import { InventoryService } from './inventoryService';
import Papa from 'papaparse';

export interface CreateVariantInput {
  size: string;
  color: string;
  sku: string;
  barcode?: string;
  priceOverrideCents?: number;
  costPriceCents?: number;
  initialStock: number;
  lowStockThreshold?: number;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  category: string;
  brand?: string;
  season?: string;
  tags?: string[];
  images?: string[];
  basePriceCents: number;
  costPriceCents?: number;
  variants: CreateVariantInput[];
}

export class ProductService {
  static async createProduct(businessId: string, input: CreateProductInput, actorId?: string) {
    if (!input.variants || input.variants.length === 0) {
      throw new Error('At least one size/color variant is required');
    }

    // Check SKU duplicates within input
    const skus = input.variants.map((v) => v.sku.trim().toUpperCase());
    const uniqueSkus = new Set(skus);
    if (uniqueSkus.size !== skus.length) {
      throw new Error('Duplicate SKUs found within the variant list');
    }

    // Check SKU uniqueness in database for this business
    const existingVariants = await ProductVariant.find({
      businessId: new Types.ObjectId(businessId),
      sku: { $in: skus },
    });
    if (existingVariants.length > 0) {
      const conflictSkus = existingVariants.map((v) => v.sku).join(', ');
      throw new Error(`The following SKUs already exist in this workspace: ${conflictSkus}`);
    }

    const product = await Product.create({
      businessId: new Types.ObjectId(businessId),
      name: input.name,
      description: input.description || '',
      category: input.category,
      brand: input.brand,
      season: input.season,
      tags: input.tags || [],
      images: input.images || [],
      basePriceCents: input.basePriceCents,
      costPriceCents: input.costPriceCents || 0,
      status: 'published',
    });

    const createdVariants = [];
    for (const v of input.variants) {
      const variant = await ProductVariant.create({
        businessId: new Types.ObjectId(businessId),
        productId: product._id,
        sku: v.sku.trim().toUpperCase(),
        barcode: v.barcode,
        size: v.size.trim(),
        color: v.color.trim(),
        priceOverrideCents: v.priceOverrideCents,
        costPriceCents: v.costPriceCents || input.costPriceCents || 0,
        onHandStock: 0,
        reservedStock: 0,
        lowStockThreshold: v.lowStockThreshold ?? 5,
        status: 'active',
      });

      if (v.initialStock && v.initialStock > 0) {
        const { variant: updated } = await InventoryService.adjustStock({
          businessId,
          variantId: variant._id.toString(),
          quantityChange: v.initialStock,
          movementType: 'initial',
          reason: 'Initial variant stock on product creation',
          actorId,
        });
        createdVariants.push(updated);
      } else {
        createdVariants.push(variant);
      }
    }

    return { product, variants: createdVariants };
  }

  static async listProducts(
    businessId: string,
    filters: {
      search?: string;
      category?: string;
      status?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query: any = { businessId: new Types.ObjectId(businessId) };

    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { brand: { $regex: filters.search, $options: 'i' } },
        { tags: { $in: [new RegExp(filters.search, 'i')] } },
      ];
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.status) {
      query.status = filters.status;
    }

    const [products, total] = await Promise.all([
      Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(query),
    ]);

    // Attach variant summary and stock counts to each product
    const productIds = products.map((p) => p._id);
    const variants = await ProductVariant.find({
      businessId: new Types.ObjectId(businessId),
      productId: { $in: productIds },
    });

    const productsWithVariants = products.map((p) => {
      const pVariants = variants.filter((v) => v.productId.toString() === p._id.toString());
      const totalOnHand = pVariants.reduce((sum, v) => sum + v.onHandStock, 0);
      const totalReserved = pVariants.reduce((sum, v) => sum + v.reservedStock, 0);
      const totalAvailable = Math.max(0, totalOnHand - totalReserved);

      return {
        ...p.toObject(),
        variants: pVariants,
        totalOnHand,
        totalReserved,
        totalAvailable,
        variantCount: pVariants.length,
      };
    });

    return {
      products: productsWithVariants,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getProductById(businessId: string, productId: string) {
    const product = await Product.findOne({
      _id: new Types.ObjectId(productId),
      businessId: new Types.ObjectId(businessId),
    });
    if (!product) throw new Error('Product not found');

    const variants = await ProductVariant.find({
      productId: product._id,
      businessId: new Types.ObjectId(businessId),
    });

    return { product, variants };
  }

  static async updateProduct(
    businessId: string,
    productId: string,
    data: Partial<CreateProductInput>,
    actorId?: string
  ) {
    const product = await Product.findOneAndUpdate(
      {
        _id: new Types.ObjectId(productId),
        businessId: new Types.ObjectId(businessId),
      },
      {
        $set: {
          name: data.name,
          description: data.description,
          category: data.category,
          brand: data.brand,
          season: data.season,
          tags: data.tags,
          images: data.images,
          basePriceCents: data.basePriceCents,
          costPriceCents: data.costPriceCents,
        },
      },
      { new: true }
    );

    if (!product) throw new Error('Product not found');
    return product;
  }

  static async addVariant(
    businessId: string,
    productId: string,
    variantData: CreateVariantInput,
    actorId?: string
  ) {
    const existing = await ProductVariant.findOne({
      businessId: new Types.ObjectId(businessId),
      sku: variantData.sku.trim().toUpperCase(),
    });
    if (existing) {
      throw new Error(`SKU ${variantData.sku} already exists in this workspace`);
    }

    const variant = await ProductVariant.create({
      businessId: new Types.ObjectId(businessId),
      productId: new Types.ObjectId(productId),
      sku: variantData.sku.trim().toUpperCase(),
      barcode: variantData.barcode,
      size: variantData.size.trim(),
      color: variantData.color.trim(),
      priceOverrideCents: variantData.priceOverrideCents,
      costPriceCents: variantData.costPriceCents,
      onHandStock: 0,
      reservedStock: 0,
      lowStockThreshold: variantData.lowStockThreshold ?? 5,
      status: 'active',
    });

    if (variantData.initialStock && variantData.initialStock > 0) {
      const { variant: updated } = await InventoryService.adjustStock({
        businessId,
        variantId: variant._id.toString(),
        quantityChange: variantData.initialStock,
        movementType: 'initial',
        reason: 'Initial variant stock',
        actorId,
      });
      return updated;
    }

    return variant;
  }

  static async duplicateProduct(businessId: string, productId: string) {
    const { product, variants } = await this.getProductById(businessId, productId);

    const dupName = `${product.name} (Copy)`;
    const newProduct = await Product.create({
      businessId: product.businessId,
      name: dupName,
      description: product.description,
      category: product.category,
      brand: product.brand,
      season: product.season,
      tags: product.tags,
      images: product.images,
      basePriceCents: product.basePriceCents,
      costPriceCents: product.costPriceCents,
      status: 'draft',
    });

    const newVariants = [];
    for (const v of variants) {
      const newSku = `${v.sku}-COPY-${Math.floor(100 + Math.random() * 900)}`;
      const newVariant = await ProductVariant.create({
        businessId: product.businessId,
        productId: newProduct._id,
        sku: newSku,
        size: v.size,
        color: v.color,
        priceOverrideCents: v.priceOverrideCents,
        costPriceCents: v.costPriceCents,
        onHandStock: 0,
        reservedStock: 0,
        lowStockThreshold: v.lowStockThreshold,
        status: 'active',
      });
      newVariants.push(newVariant);
    }

    return { product: newProduct, variants: newVariants };
  }

  /**
   * Preview CSV rows before committing
   */
  static async previewCsvImport(businessId: string, csvContent: string) {
    const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    const rows = parsed.data as any[];

    const previewRows: any[] = [];
    const seenSkus = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const errors: string[] = [];

      const productName = row['Product Name'] || row['name'] || row['Product'];
      const sku = (row['SKU'] || row['sku'] || '').trim().toUpperCase();
      const size = row['Size'] || row['size'];
      const color = row['Color'] || row['color'];
      const price = parseFloat(row['Price'] || row['price'] || '0');
      const stock = parseInt(row['Stock'] || row['stock'] || '0', 10);
      const category = row['Category'] || row['category'] || 'General';

      if (!productName) errors.push('Missing Product Name');
      if (!sku) errors.push('Missing SKU');
      if (!size) errors.push('Missing Size');
      if (!color) errors.push('Missing Color');
      if (isNaN(price) || price < 0) errors.push('Invalid Price');
      if (isNaN(stock) || stock < 0) errors.push('Invalid Stock');

      if (sku) {
        if (seenSkus.has(sku)) {
          errors.push(`Duplicate SKU "${sku}" found within CSV`);
        } else {
          seenSkus.add(sku);
          const dbExists = await ProductVariant.findOne({
            businessId: new Types.ObjectId(businessId),
            sku,
          });
          if (dbExists) {
            errors.push(`SKU "${sku}" already exists in workspace`);
          }
        }
      }

      previewRows.push({
        rowNumber: index + 1,
        productName,
        category,
        sku,
        size,
        color,
        price,
        stock,
        isValid: errors.length === 0,
        errors,
      });
    }

    return {
      totalRows: rows.length,
      validRowsCount: previewRows.filter((r) => r.isValid).length,
      invalidRowsCount: previewRows.filter((r) => !r.isValid).length,
      rows: previewRows,
    };
  }

  /**
   * Commit verified CSV rows
   */
  static async commitCsvImport(businessId: string, rows: any[], actorId?: string) {
    const productMap = new Map<string, any>();
    const createdCount = { products: 0, variants: 0 };

    for (const row of rows) {
      if (!row.isValid) continue;

      let product = productMap.get(row.productName);
      if (!product) {
        product = await Product.findOne({
          businessId: new Types.ObjectId(businessId),
          name: row.productName,
        });

        if (!product) {
          product = await Product.create({
            businessId: new Types.ObjectId(businessId),
            name: row.productName,
            category: row.category || 'Apparel',
            basePriceCents: Math.round(row.price * 100),
            status: 'published',
          });
          createdCount.products++;
        }
        productMap.set(row.productName, product);
      }

      const variant = await ProductVariant.create({
        businessId: new Types.ObjectId(businessId),
        productId: product._id,
        sku: row.sku.trim().toUpperCase(),
        size: row.size.trim(),
        color: row.color.trim(),
        priceOverrideCents: Math.round(row.price * 100),
        onHandStock: 0,
        reservedStock: 0,
        lowStockThreshold: 5,
        status: 'active',
      });

      if (row.stock && row.stock > 0) {
        await InventoryService.adjustStock({
          businessId,
          variantId: variant._id.toString(),
          quantityChange: row.stock,
          movementType: 'initial',
          reason: 'CSV Import initial stock',
          actorId,
        });
      }

      createdCount.variants++;
    }

    return createdCount;
  }

  /**
   * Export all variants as CSV formatted string
   */
  static async exportVariantsCsv(businessId: string): Promise<string> {
    const variants = await ProductVariant.find({
      businessId: new Types.ObjectId(businessId),
    }).populate('productId', 'name category brand basePriceCents');

    const data = variants.map((v: any) => ({
      'Product Name': v.productId?.name || 'Unknown',
      'Category': v.productId?.category || '',
      'Brand': v.productId?.brand || '',
      'SKU': v.sku,
      'Size': v.size,
      'Color': v.color,
      'Price': ((v.priceOverrideCents || v.productId?.basePriceCents || 0) / 100).toFixed(2),
      'On Hand Stock': v.onHandStock,
      'Reserved Stock': v.reservedStock,
      'Available Stock': Math.max(0, v.onHandStock - v.reservedStock),
      'Status': v.status,
    }));

    return Papa.unparse(data);
  }
}
