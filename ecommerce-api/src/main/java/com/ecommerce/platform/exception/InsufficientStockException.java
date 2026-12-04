package com.ecommerce.platform.exception;

public class InsufficientStockException extends RuntimeException {

    private final Long productId;
    private final String sku;
    private final int requestedQuantity;
    private final int availableStock;

    public InsufficientStockException(Long productId, String sku, String productName, int requestedQuantity, int availableStock) {
        super(String.format(
                "Insufficient stock for '%s' (SKU: %s). Requested: %d, available: %d",
                productName, sku, requestedQuantity, availableStock
        ));
        this.productId = productId;
        this.sku = sku;
        this.requestedQuantity = requestedQuantity;
        this.availableStock = availableStock;
    }

    public Long getProductId() {
        return productId;
    }

    public String getSku() {
        return sku;
    }

    public int getRequestedQuantity() {
        return requestedQuantity;
    }

    public int getAvailableStock() {
        return availableStock;
    }
}
