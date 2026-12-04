package com.ecommerce.platform.mapper;

import com.ecommerce.platform.dto.OrderItemResponse;
import com.ecommerce.platform.dto.OrderResponse;
import com.ecommerce.platform.dto.OrderSummaryResponse;
import com.ecommerce.platform.entity.CustomerOrder;
import com.ecommerce.platform.entity.OrderItem;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class OrderMapper {

    public OrderItemResponse toItemResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getId(),
                item.getProduct().getId(),
                item.getProductNameSnapshot(),
                item.getSkuSnapshot(),
                item.getUnitPriceSnapshot(),
                item.getQuantity(),
                item.getLineTotal()
        );
    }

    public OrderResponse toDetailResponse(CustomerOrder order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(this::toItemResponse)
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomer() != null ? order.getCustomer().getId() : null,
                order.getCustomerName(),
                order.getCustomerEmail(),
                order.getCustomerPhone(),
                order.getShippingAddress(),
                order.getSubtotal(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getStatus().allowedNextStatuses(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }

    public OrderSummaryResponse toSummaryResponse(CustomerOrder order, int itemCount, int totalQuantity) {
        return new OrderSummaryResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomerName(),
                order.getCustomerEmail(),
                order.getCustomerPhone(),
                order.getSubtotal(),
                order.getTotalAmount(),
                order.getStatus(),
                itemCount,
                totalQuantity,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
