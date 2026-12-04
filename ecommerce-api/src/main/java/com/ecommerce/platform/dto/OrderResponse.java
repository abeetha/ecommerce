package com.ecommerce.platform.dto;

import com.ecommerce.platform.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long customerId,
        String customerName,
        String customerEmail,
        String customerPhone,
        String shippingAddress,
        BigDecimal subtotal,
        BigDecimal totalAmount,
        OrderStatus status,
        List<OrderStatus> allowedNextStatuses,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {
}
