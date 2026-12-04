package com.ecommerce.platform.dto;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long productId,
        String productNameSnapshot,
        String skuSnapshot,
        BigDecimal unitPriceSnapshot,
        Integer quantity,
        BigDecimal lineTotal
) {
}
