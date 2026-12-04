package com.ecommerce.platform.controller;

import com.ecommerce.platform.dto.DashboardMetricsResponse;
import com.ecommerce.platform.dto.OrderSummaryResponse;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.exception.GlobalExceptionHandler;
import com.ecommerce.platform.service.DashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DashboardController.class)
@Import(GlobalExceptionHandler.class)
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardService dashboardService;

    @Test
    void getDashboardMetricsReturnsAggregatedOperationalSnapshot() throws Exception {
        Map<OrderStatus, Long> ordersByStatus = new EnumMap<>(OrderStatus.class);
        ordersByStatus.put(OrderStatus.PENDING, 2L);
        ordersByStatus.put(OrderStatus.CONFIRMED, 1L);
        ordersByStatus.put(OrderStatus.PROCESSING, 1L);
        ordersByStatus.put(OrderStatus.SHIPPED, 0L);
        ordersByStatus.put(OrderStatus.DELIVERED, 3L);
        ordersByStatus.put(OrderStatus.CANCELLED, 1L);

        Instant now = Instant.parse("2026-11-29T12:00:00Z");
        OrderSummaryResponse recentOrder = new OrderSummaryResponse(
                10L,
                "ORD-20261129-001010",
                "Elena Vance",
                "elena.vance@example.com",
                "+1-555-0101",
                new BigDecimal("1428.99"),
                new BigDecimal("1428.99"),
                OrderStatus.PENDING,
                2,
                2,
                now,
                now
        );

        DashboardMetricsResponse response = new DashboardMetricsResponse(
                8L,
                7L,
                2L,
                1L,
                8L,
                2L,
                new BigDecimal("6420.50"),
                ordersByStatus,
                List.of(recentOrder)
        );
        when(dashboardService.getDashboardMetrics()).thenReturn(response);

        mockMvc.perform(get("/api/v1/dashboard/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(8))
                .andExpect(jsonPath("$.activeProducts").value(7))
                .andExpect(jsonPath("$.lowStockProducts").value(2))
                .andExpect(jsonPath("$.outOfStockProducts").value(1))
                .andExpect(jsonPath("$.totalOrders").value(8))
                .andExpect(jsonPath("$.pendingOrders").value(2))
                .andExpect(jsonPath("$.totalRevenue").value(6420.50))
                .andExpect(jsonPath("$.ordersByStatus.PENDING").value(2))
                .andExpect(jsonPath("$.ordersByStatus.DELIVERED").value(3))
                .andExpect(jsonPath("$.ordersByStatus.CANCELLED").value(1))
                .andExpect(jsonPath("$.recentOrders[0].orderNumber").value("ORD-20261129-001010"));

        verify(dashboardService).getDashboardMetrics();
    }
}
