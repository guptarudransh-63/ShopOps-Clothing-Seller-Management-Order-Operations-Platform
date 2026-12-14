import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { ProductService } from '../services/productService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class ProductController {
  static async createProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const result = await ProductService.createProduct(
        req.business!._id.toString(),
        req.body,
        req.user?._id.toString()
      );
      return sendSuccess(res, result, 'Product and variants created', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async listProducts(req: AuthenticatedRequest, res: Response) {
    try {
      const { search, category, status, page, limit } = req.query;
      const result = await ProductService.listProducts(req.business!._id.toString(), {
        search: search as string,
        category: category as string,
        status: status as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async getProductById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const result = await ProductService.getProductById(req.business!._id.toString(), id);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, err.message, 404);
    }
  }

  static async updateProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const result = await ProductService.updateProduct(
        req.business!._id.toString(),
        id,
        req.body,
        req.user?._id.toString()
      );
      return sendSuccess(res, result, 'Product updated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async addVariant(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const result = await ProductService.addVariant(
        req.business!._id.toString(),
        id,
        req.body,
        req.user?._id.toString()
      );
      return sendSuccess(res, result, 'Variant added', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async duplicateProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const result = await ProductService.duplicateProduct(req.business!._id.toString(), id);
      return sendSuccess(res, result, 'Product duplicated', 201);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async previewCsv(req: AuthenticatedRequest, res: Response) {
    try {
      const { csvContent } = req.body;
      if (!csvContent) throw new Error('Missing csvContent');
      const result = await ProductService.previewCsvImport(req.business!._id.toString(), csvContent);
      return sendSuccess(res, result, 'CSV Preview generated');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async commitCsv(req: AuthenticatedRequest, res: Response) {
    try {
      const { rows } = req.body;
      if (!rows || !Array.isArray(rows)) throw new Error('Missing valid rows array');
      const result = await ProductService.commitCsvImport(
        req.business!._id.toString(),
        rows,
        req.user?._id.toString()
      );
      return sendSuccess(res, result, 'CSV Import completed successfully');
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }

  static async exportCsv(req: AuthenticatedRequest, res: Response) {
    try {
      const csv = await ProductService.exportVariantsCsv(req.business!._id.toString());
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="variants.csv"');
      return res.send(csv);
    } catch (err: any) {
      return sendError(res, err.message, 400);
    }
  }
}
