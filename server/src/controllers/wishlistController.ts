import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { ApiError } from '../utils/apiError';
import mongoose from 'mongoose';

export const getWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await User.findById(req.user?._id).select('wishlist').populate('wishlist').lean();
    if (!user) {
      return next(new ApiError('User not found', 404));
    }

    res.status(200).json({
      success: true,
      data: user.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const addToWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { productId } = req.body;
    if (!productId || !mongoose.Types.ObjectId.isValid(String(productId))) {
      return next(new ApiError('Valid product ID is required', 400));
    }

    const productExists = await Product.exists({ _id: productId });
    if (!productExists) {
      return next(new ApiError('Product not found', 404));
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user?._id,
      { $addToSet: { wishlist: new mongoose.Types.ObjectId(String(productId)) } },
      { new: true }
    )
      .select('wishlist')
      .populate('wishlist')
      .lean();

    if (!updatedUser) {
      return next(new ApiError('User not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Product added to wishlist',
      data: updatedUser.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const removeFromWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { productId } = req.params;
    if (!productId || !mongoose.Types.ObjectId.isValid(String(productId))) {
      return next(new ApiError('Valid product ID is required', 400));
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user?._id,
      { $pull: { wishlist: new mongoose.Types.ObjectId(String(productId)) } },
      { new: true }
    )
      .select('wishlist')
      .populate('wishlist')
      .lean();

    if (!updatedUser) {
      return next(new ApiError('User not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Product removed from wishlist',
      data: updatedUser.wishlist,
    });
  } catch (error) {
    next(error);
  }
};
