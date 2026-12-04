package com.ecommerce.platform.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderCreateRequest(
        @NotBlank(message = "Customer name is required")
        @Size(max = 150, message = "Customer name must not exceed 150 characters")
        String customerName,

        @NotBlank(message = "Customer email is required")
        @Email(message = "Please provide a valid email address")
        @Size(max = 255, message = "Customer email must not exceed 255 characters")
        String customerEmail,

        @NotBlank(message = "Customer phone is required")
        @Size(max = 40, message = "Customer phone must not exceed 40 characters")
        String customerPhone,

        @NotBlank(message = "Shipping address is required")
        @Size(max = 500, message = "Shipping address must not exceed 500 characters")
        String shippingAddress,

        @NotEmpty(message = "Order must contain at least one item")
        @Valid
        List<OrderItemRequest> items
) {
}
