package com.ecommerce.platform.service;

import com.ecommerce.platform.dto.PageResponse;
import com.ecommerce.platform.dto.ProductCreateRequest;
import com.ecommerce.platform.dto.ProductResponse;
import com.ecommerce.platform.dto.ProductStatusUpdateRequest;
import com.ecommerce.platform.dto.ProductUpdateRequest;
import com.ecommerce.platform.entity.Product;
import com.ecommerce.platform.exception.DuplicateSkuException;
import com.ecommerce.platform.exception.ResourceNotFoundException;
import com.ecommerce.platform.mapper.ProductMapper;
import com.ecommerce.platform.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(productRepository, new ProductMapper());
    }

    @Test
    void createProductNormalizesSkuAndDefaultsActiveToTrue() {
        ProductCreateRequest request = new ProductCreateRequest(
                "  sku-mouse-01 ",
                "  Wireless Mouse  ",
                "   ",
                new BigDecimal("49.9"),
                25,
                null
        );

        when(productRepository.existsBySkuIgnoreCase("SKU-MOUSE-01")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 1L);
            return saved;
        });

        ProductResponse response = productService.createProduct(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.sku()).isEqualTo("SKU-MOUSE-01");
        assertThat(response.name()).isEqualTo("Wireless Mouse");
        assertThat(response.description()).isNull();
        assertThat(response.price()).isEqualByComparingTo("49.90");
        assertThat(response.stockQuantity()).isEqualTo(25);
        assertThat(response.active()).isTrue();
    }

    @Test
    void createProductRejectsDuplicateSku() {
        ProductCreateRequest request = new ProductCreateRequest(
                "sku-dup-01",
                "Duplicate Item",
                "desc",
                new BigDecimal("19.99"),
                5,
                true
        );
        when(productRepository.existsBySkuIgnoreCase("SKU-DUP-01")).thenReturn(true);

        assertThatThrownBy(() -> productService.createProduct(request))
                .isInstanceOf(DuplicateSkuException.class)
                .hasMessageContaining("SKU-DUP-01");

        verify(productRepository, never()).save(any());
    }

    @Test
    void updateProductUpdatesFieldsAndPreservesActiveWhenNull() {
        Product existing = new Product(
                "SKU-OLD-01",
                "Old Name",
                "Old desc",
                new BigDecimal("100.00"),
                10,
                false
        );
        ReflectionTestUtils.setField(existing, "id", 7L);

        ProductUpdateRequest request = new ProductUpdateRequest(
                "sku-new-01",
                "  New Name ",
                " Updated desc ",
                new BigDecimal("125.50"),
                14,
                null
        );

        when(productRepository.findById(7L)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySkuIgnoreCaseAndIdNot("SKU-NEW-01", 7L)).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.updateProduct(7L, request);

        assertThat(response.sku()).isEqualTo("SKU-NEW-01");
        assertThat(response.name()).isEqualTo("New Name");
        assertThat(response.description()).isEqualTo("Updated desc");
        assertThat(response.price()).isEqualByComparingTo("125.50");
        assertThat(response.stockQuantity()).isEqualTo(14);
        assertThat(response.active()).isFalse();
    }

    @Test
    void updateProductRejectsSkuOwnedByDifferentProduct() {
        Product existing = new Product("SKU-A", "Item A", null, new BigDecimal("10.00"), 5, true);
        ReflectionTestUtils.setField(existing, "id", 1L);

        ProductUpdateRequest request = new ProductUpdateRequest(
                "SKU-B", "Item A", null, new BigDecimal("10.00"), 5, true
        );

        when(productRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySkuIgnoreCaseAndIdNot("SKU-B", 1L)).thenReturn(true);

        assertThatThrownBy(() -> productService.updateProduct(1L, request))
                .isInstanceOf(DuplicateSkuException.class);
        verify(productRepository, never()).save(any());
    }

    @Test
    void updateProductStatusTogglesActiveFlag() {
        Product existing = new Product("SKU-A", "Item A", null, new BigDecimal("10.00"), 5, true);
        ReflectionTestUtils.setField(existing, "id", 3L);

        when(productRepository.findById(3L)).thenReturn(Optional.of(existing));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse updated = productService.updateProductStatus(3L, new ProductStatusUpdateRequest(false));

        assertThat(updated.active()).isFalse();
    }

    @Test
    void getProductByIdThrowsWhenMissing() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductById(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("99");
    }

    @Test
    @SuppressWarnings("unchecked")
    void listProductsClampsBoundsAndFallsBackOnUnknownSortField() {
        Product product = new Product("SKU-1", "Keyboard", null, new BigDecimal("99.00"), 8, true);
        ReflectionTestUtils.setField(product, "id", 1L);
        Page<Product> page = new PageImpl<>(List.of(product));

        when(productRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        PageResponse<ProductResponse> result = productService.listProducts(
                "key", true, -5, 500, "maliciousSqlField", "asc"
        );

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(productRepository).findAll(any(Specification.class), pageableCaptor.capture());
        Pageable used = pageableCaptor.getValue();

        assertThat(used.getPageNumber()).isEqualTo(0);
        assertThat(used.getPageSize()).isEqualTo(100);
        assertThat(used.getSort()).isEqualTo(Sort.by(Sort.Direction.ASC, "createdAt"));
        assertThat(result.content()).hasSize(1);
    }
}
