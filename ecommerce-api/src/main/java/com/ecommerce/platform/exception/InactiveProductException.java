package com.ecommerce.platform.exception;

public class InactiveProductException extends RuntimeException {

    private final Long productId;
    private final String sku;

    public InactiveProductException(Long productId, String sku, String productName) {
        super(String.format("Product '%s' (SKU: %s) is inactive and cannot be ordered", productName, sku));
        this.productId = productId;
        this.sku = sku;
    }

    public Long getProductId() {
        return productId;
    }

    public String getSku() {
        return sku;
    }
}
