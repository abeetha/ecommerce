package com.ecommerce.platform.service;

import com.ecommerce.platform.dto.DashboardMetricsResponse;
import com.ecommerce.platform.dto.OrderSummaryResponse;
import com.ecommerce.platform.entity.CustomerOrder;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.mapper.OrderMapper;
import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.OrderItemRepository;
import com.ecommerce.platform.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final int LOW_STOCK_THRESHOLD = 10;

    private final ProductRepository productRepository;
    private final CustomerOrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderMapper orderMapper;

    public DashboardService(
            ProductRepository productRepository,
            CustomerOrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            OrderMapper orderMapper
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.orderMapper = orderMapper;
    }

    @Transactional(readOnly = true)
    public DashboardMetricsResponse getDashboardMetrics() {
        long totalProducts = productRepository.count();
        long activeProducts = productRepository.countByActiveTrue();
        long outOfStockProducts = productRepository.countByActiveTrueAndStockQuantityEquals(0);
        long lowStockProducts = productRepository.countByActiveTrueAndStockQuantityGreaterThanAndStockQuantityLessThanEqual(
                0, LOW_STOCK_THRESHOLD
        );

        long totalOrders = orderRepository.count();
        Map<OrderStatus, Long> ordersByStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            ordersByStatus.put(status, orderRepository.countByStatus(status));
        }
        long pendingOrders = ordersByStatus.getOrDefault(OrderStatus.PENDING, 0L);

        BigDecimal totalRevenue = orderRepository.sumTotalAmountByStatusNot(OrderStatus.CANCELLED)
                .setScale(2, RoundingMode.HALF_UP);

        List<CustomerOrder> recentEntities = orderRepository.findTop5ByOrderByCreatedAtDesc();
        Map<Long, OrderItemRepository.OrderItemCountProjection> countMap = recentEntities.isEmpty()
                ? Map.of()
                : orderItemRepository.summarizeByOrderIds(
                        recentEntities.stream().map(CustomerOrder::getId).toList()
                ).stream().collect(Collectors.toMap(
                        OrderItemRepository.OrderItemCountProjection::getOrderId,
                        Function.identity()
                ));

        List<OrderSummaryResponse> recentOrders = recentEntities.stream()
                .map(order -> {
                    OrderItemRepository.OrderItemCountProjection summary = countMap.get(order.getId());
                    int itemCount = summary != null ? summary.getItemCount().intValue() : 0;
                    int totalQty = summary != null ? summary.getTotalQuantity().intValue() : 0;
                    return orderMapper.toSummaryResponse(order, itemCount, totalQty);
                })
                .toList();

        return new DashboardMetricsResponse(
                totalProducts,
                activeProducts,
                lowStockProducts,
                outOfStockProducts,
                totalOrders,
                pendingOrders,
                totalRevenue,
                ordersByStatus,
                recentOrders
        );
    }
}
