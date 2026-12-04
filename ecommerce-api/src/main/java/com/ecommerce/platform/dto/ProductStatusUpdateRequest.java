package com.ecommerce.platform.dto;

import jakarta.validation.constraints.NotNull;

public record ProductStatusUpdateRequest(
        @NotNull(message = "Active status is required")
        Boolean active
) {
}
