import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { JobApplication } from '../models/JobApplication';
import { Contact } from '../models/Contact';

export const getDashboardAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      lowStockCount,
      lowStockProducts,
      revenueAgg,
      recentOrders,
      monthlySales,
      pendingApplications,
      newInquiries,
    ] = await Promise.all([
      Order.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments(),
      Product.countDocuments({ stock: { $lte: 10 } }),
      Product.find({ stock: { $lte: 10 } })
        .select('name stock price category')
        .limit(6)
        .lean(),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
      ]),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Order.aggregate([
        {
          $match: {
            paymentStatus: 'paid',
            createdAt: { $gte: sixMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$total' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      JobApplication.countDocuments({
        status: { $in: ['Received', 'Under Review'] },
      }),
      Contact.countDocuments({ status: 'New' }),
    ]);

    const totalRevenue = revenueAgg.length ? revenueAgg[0].totalRevenue : 0;

    // Format months
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const formattedSales = monthlySales.map((m) => ({
      month: `${monthNames[(m._id.month || 1) - 1] || `M${m._id.month}`}`,
      revenue: m.revenue,
      orders: m.orders,
    }));

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalRevenue,
          totalOrders,
          totalCustomers,
          totalProducts,
          lowStockCount,
          pendingApplications,
          newInquiries,
        },
        lowStockProducts,
        recentOrders,
        monthlySales: formattedSales,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all customers list
export const getAllCustomers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email phone')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};
