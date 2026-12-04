package com.ecommerce.platform.controller;

import com.ecommerce.platform.config.CorsConfig;
import com.ecommerce.platform.dto.PageResponse;
import com.ecommerce.platform.dto.ProductCreateRequest;
import com.ecommerce.platform.dto.ProductResponse;
import com.ecommerce.platform.dto.ProductStatusUpdateRequest;
import com.ecommerce.platform.dto.ProductUpdateRequest;
import com.ecommerce.platform.exception.DuplicateSkuException;
import com.ecommerce.platform.exception.GlobalExceptionHandler;
import com.ecommerce.platform.exception.ResourceNotFoundException;
import com.ecommerce.platform.service.ProductService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProductController.class)
@Import({GlobalExceptionHandler.class, CorsConfig.class})
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ProductService productService;

    private ProductResponse sampleProduct(Long id, boolean active) {
        Instant now = Instant.parse("2026-11-29T10:00:00Z");
        return new ProductResponse(
                id,
                "SKU-LAPTOP-01",
                "ProBook 15",
                "Enterprise ultrabook",
                new BigDecimal("1299.99"),
                15,
                active,
                now,
                now
        );
    }

    @Test
    void listProductsReturnsPaginatedResultsWithQueryParameters() throws Exception {
        PageResponse<ProductResponse> pageResponse = new PageResponse<>(
                List.of(sampleProduct(1L, true)),
                1,
                10,
                11,
                2,
                false,
                true
        );
        when(productService.listProducts("laptop", true, 1, 10, "price", "asc"))
                .thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/products")
                        .param("search", "laptop")
                        .param("active", "true")
                        .param("page", "1")
                        .param("size", "10")
                        .param("sortBy", "price")
                        .param("sortDir", "asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.content[0].sku").value("SKU-LAPTOP-01"))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(11))
                .andExpect(jsonPath("$.totalPages").value(2));

        verify(productService).listProducts("laptop", true, 1, 10, "price", "asc");
    }

    @Test
    void listProductsUsesDefaultPaginationAndSorting() throws Exception {
        PageResponse<ProductResponse> pageResponse = new PageResponse<>(
                List.of(), 0, 20, 0, 0, true, true
        );
        when(productService.listProducts(null, null, 0, 20, "createdAt", "desc"))
                .thenReturn(pageResponse);

        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20));

        verify(productService).listProducts(null, null, 0, 20, "createdAt", "desc");
    }

    @Test
    void getProductByIdReturnsProductWhenFound() throws Exception {
        when(productService.getProductById(42L)).thenReturn(sampleProduct(42L, true));

        mockMvc.perform(get("/api/v1/products/42"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.sku").value("SKU-LAPTOP-01"))
                .andExpect(jsonPath("$.price").value(1299.99));
    }

    @Test
    void getProductByIdReturns404WhenNotFound() throws Exception {
        when(productService.getProductById(999L))
                .thenThrow(new ResourceNotFoundException("Product not found with id: 999"));

        mockMvc.perform(get("/api/v1/products/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(jsonPath("$.path").value("/api/v1/products/999"));
    }

    @Test
    void createProductReturns201WithLocationHeader() throws Exception {
        ProductCreateRequest request = new ProductCreateRequest(
                "SKU-LAPTOP-01",
                "ProBook 15",
                "Enterprise ultrabook",
                new BigDecimal("1299.99"),
                15,
                true
        );
        when(productService.createProduct(any(ProductCreateRequest.class)))
                .thenReturn(sampleProduct(10L, true));

        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/v1/products/10")))
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.sku").value("SKU-LAPTOP-01"));
    }

    @Test
    void createProductReturns400OnValidationFailure() throws Exception {
        ProductCreateRequest invalid = new ProductCreateRequest(
                "BAD SKU!",
                "",
                "desc",
                new BigDecimal("0.00"),
                -5,
                true
        );

        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.sku").exists())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.price").exists())
                .andExpect(jsonPath("$.fieldErrors.stockQuantity").exists());
    }

    @Test
    void createProductReturns409OnDuplicateSku() throws Exception {
        ProductCreateRequest request = new ProductCreateRequest(
                "SKU-LAPTOP-01",
                "ProBook 15",
                "desc",
                new BigDecimal("1299.99"),
                10,
                true
        );
        when(productService.createProduct(any(ProductCreateRequest.class)))
                .thenThrow(new DuplicateSkuException("SKU-LAPTOP-01"));

        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SKU"))
                .andExpect(jsonPath("$.fieldErrors.sku").exists());
    }

    @Test
    void updateProductReturns200WithUpdatedProduct() throws Exception {
        ProductUpdateRequest request = new ProductUpdateRequest(
                "SKU-LAPTOP-01",
                "ProBook 15 Gen 2",
                "Updated description",
                new BigDecimal("1399.00"),
                20,
                true
        );
        ProductResponse updated = new ProductResponse(
                5L,
                "SKU-LAPTOP-01",
                "ProBook 15 Gen 2",
                "Updated description",
                new BigDecimal("1399.00"),
                20,
                true,
                Instant.parse("2026-11-29T10:00:00Z"),
                Instant.parse("2026-11-29T11:00:00Z")
        );
        when(productService.updateProduct(eq(5L), any(ProductUpdateRequest.class))).thenReturn(updated);

        mockMvc.perform(put("/api/v1/products/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.name").value("ProBook 15 Gen 2"))
                .andExpect(jsonPath("$.stockQuantity").value(20));
    }

    @Test
    void updateProductStatusReturns200() throws Exception {
        ProductStatusUpdateRequest request = new ProductStatusUpdateRequest(false);
        when(productService.updateProductStatus(eq(5L), any(ProductStatusUpdateRequest.class)))
                .thenReturn(sampleProduct(5L, false));

        mockMvc.perform(patch("/api/v1/products/5/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.active").value(false));
    }

    @Test
    void updateProductStatusReturns400WhenActiveIsNull() throws Exception {
        mockMvc.perform(patch("/api/v1/products/5/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.active").exists());
    }

    @Test
    void corsPreflightAllowsConfiguredOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/products")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5174")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5174"));
    }

    @Test
    void corsPreflightRejectsUnconfiguredOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/products")
                        .header(HttpHeaders.ORIGIN, "http://evil-origin.example.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }
}
