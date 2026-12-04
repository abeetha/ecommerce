package com.ecommerce.platform.dto;

import com.ecommerce.platform.entity.OrderStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardMetricsResponse(
        long totalProducts,
        long activeProducts,
        long lowStockProducts,
        long outOfStockProducts,
        long totalOrders,
        long pendingOrders,
        BigDecimal totalRevenue,
        Map<OrderStatus, Long> ordersByStatus,
        List<OrderSummaryResponse> recentOrders
) {
}
