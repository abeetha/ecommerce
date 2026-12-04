package com.ecommerce.platform.service;

import com.ecommerce.platform.dto.DashboardMetricsResponse;
import com.ecommerce.platform.entity.Customer;
import com.ecommerce.platform.entity.CustomerOrder;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.mapper.OrderMapper;
import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.OrderItemRepository;
import com.ecommerce.platform.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CustomerOrderRepository orderRepository;

    @Mock
    private OrderItemRepository orderItemRepository;

    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(
                productRepository,
                orderRepository,
                orderItemRepository,
                new OrderMapper()
        );
    }

    @Test
    void getDashboardMetricsAggregatesCatalogOrderRevenueAndRecentOrders() {
        when(productRepository.count()).thenReturn(8L);
        when(productRepository.countByActiveTrue()).thenReturn(7L);
        when(productRepository.countByActiveTrueAndStockQuantityEquals(0)).thenReturn(1L);
        when(productRepository.countByActiveTrueAndStockQuantityGreaterThanAndStockQuantityLessThanEqual(0, 10))
                .thenReturn(2L);

        when(orderRepository.count()).thenReturn(4L);
        when(orderRepository.countByStatus(OrderStatus.PENDING)).thenReturn(1L);
        when(orderRepository.countByStatus(OrderStatus.CONFIRMED)).thenReturn(0L);
        when(orderRepository.countByStatus(OrderStatus.PROCESSING)).thenReturn(1L);
        when(orderRepository.countByStatus(OrderStatus.SHIPPED)).thenReturn(0L);
        when(orderRepository.countByStatus(OrderStatus.DELIVERED)).thenReturn(1L);
        when(orderRepository.countByStatus(OrderStatus.CANCELLED)).thenReturn(1L);
        when(orderRepository.sumTotalAmountByStatusNot(OrderStatus.CANCELLED))
                .thenReturn(new BigDecimal("2727.92"));

        Customer customer = new Customer("Elena Vance", "elena@example.com", "+1-555-0101");
        CustomerOrder recent = new CustomerOrder(
                "ORD-20261129-001001", customer, "Elena Vance", "elena@example.com", "+1-555-0101", "Austin, TX"
        );
        ReflectionTestUtils.setField(recent, "id", 10L);
        when(orderRepository.findTop5ByOrderByCreatedAtDesc()).thenReturn(List.of(recent));

        OrderItemRepository.OrderItemCountProjection projection =
                mock(OrderItemRepository.OrderItemCountProjection.class);
        when(projection.getOrderId()).thenReturn(10L);
        when(projection.getItemCount()).thenReturn(2L);
        when(projection.getTotalQuantity()).thenReturn(3L);
        when(orderItemRepository.summarizeByOrderIds(List.of(10L))).thenReturn(List.of(projection));

        DashboardMetricsResponse metrics = dashboardService.getDashboardMetrics();

        assertThat(metrics.totalProducts()).isEqualTo(8L);
        assertThat(metrics.activeProducts()).isEqualTo(7L);
        assertThat(metrics.lowStockProducts()).isEqualTo(2L);
        assertThat(metrics.outOfStockProducts()).isEqualTo(1L);
        assertThat(metrics.totalOrders()).isEqualTo(4L);
        assertThat(metrics.pendingOrders()).isEqualTo(1L);
        assertThat(metrics.totalRevenue()).isEqualByComparingTo("2727.92");
        assertThat(metrics.ordersByStatus()).containsEntry(OrderStatus.PENDING, 1L)
                .containsEntry(OrderStatus.CANCELLED, 1L);
        assertThat(metrics.recentOrders()).hasSize(1);
        assertThat(metrics.recentOrders().getFirst().itemCount()).isEqualTo(2);
        assertThat(metrics.recentOrders().getFirst().totalQuantity()).isEqualTo(3);
    }

    @Test
    void getDashboardMetricsSkipsOrderItemSummaryQueryWhenNoRecentOrdersExist() {
        when(productRepository.count()).thenReturn(0L);
        when(productRepository.countByActiveTrue()).thenReturn(0L);
        when(productRepository.countByActiveTrueAndStockQuantityEquals(0)).thenReturn(0L);
        when(productRepository.countByActiveTrueAndStockQuantityGreaterThanAndStockQuantityLessThanEqual(0, 10))
                .thenReturn(0L);
        when(orderRepository.count()).thenReturn(0L);
        for (OrderStatus status : OrderStatus.values()) {
            when(orderRepository.countByStatus(status)).thenReturn(0L);
        }
        when(orderRepository.sumTotalAmountByStatusNot(OrderStatus.CANCELLED)).thenReturn(BigDecimal.ZERO);
        when(orderRepository.findTop5ByOrderByCreatedAtDesc()).thenReturn(List.of());

        DashboardMetricsResponse metrics = dashboardService.getDashboardMetrics();

        assertThat(metrics.totalRevenue()).isEqualByComparingTo("0.00");
        assertThat(metrics.recentOrders()).isEmpty();
        verify(orderItemRepository, never()).summarizeByOrderIds(org.mockito.ArgumentMatchers.anyCollection());
    }
}
