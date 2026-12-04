package com.ecommerce.platform.dto;

import com.ecommerce.platform.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderSummaryResponse(
        Long id,
        String orderNumber,
        String customerName,
        String customerEmail,
        String customerPhone,
        BigDecimal subtotal,
        BigDecimal totalAmount,
        OrderStatus status,
        int itemCount,
        int totalQuantity,
        Instant createdAt,
        Instant updatedAt
) {
}
