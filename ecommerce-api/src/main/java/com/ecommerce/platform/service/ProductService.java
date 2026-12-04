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
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "sku", "name", "price", "stockQuantity", "active", "createdAt", "updatedAt"
    );

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    public ProductService(ProductRepository productRepository, ProductMapper productMapper) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> listProducts(
            String search,
            Boolean active,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String resolvedSortBy = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, resolvedSortBy));

        Specification<Product> spec = buildSpecification(search, active);
        Page<ProductResponse> resultPage = productRepository.findAll(spec, pageable)
                .map(productMapper::toResponse);
        return PageResponse.from(resultPage);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = findProductOrThrow(id);
        return productMapper.toResponse(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductCreateRequest request) {
        String normalizedSku = normalizeSku(request.sku());
        if (productRepository.existsBySkuIgnoreCase(normalizedSku)) {
            throw new DuplicateSkuException(normalizedSku);
        }

        boolean active = request.active() == null || request.active();
        Product product = new Product(
                normalizedSku,
                request.name().trim(),
                normalizeOptionalText(request.description()),
                request.price(),
                request.stockQuantity(),
                active
        );

        Product saved = productRepository.save(product);
        return productMapper.toResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductUpdateRequest request) {
        Product product = findProductOrThrow(id);
        String normalizedSku = normalizeSku(request.sku());

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(normalizedSku, id)) {
            throw new DuplicateSkuException(normalizedSku);
        }

        product.setSku(normalizedSku);
        product.setName(request.name().trim());
        product.setDescription(normalizeOptionalText(request.description()));
        product.setPrice(request.price());
        product.setStockQuantity(request.stockQuantity());
        if (request.active() != null) {
            product.setActive(request.active());
        }

        Product updated = productRepository.save(product);
        return productMapper.toResponse(updated);
    }

    @Transactional
    public ProductResponse updateProductStatus(Long id, ProductStatusUpdateRequest request) {
        Product product = findProductOrThrow(id);
        product.setActive(request.active());
        Product updated = productRepository.save(product);
        return productMapper.toResponse(updated);
    }

    private Product findProductOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    private Specification<Product> buildSpecification(String search, Boolean active) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                Predicate nameLike = cb.like(cb.lower(root.get("name")), pattern);
                Predicate skuLike = cb.like(cb.lower(root.get("sku")), pattern);
                Predicate descLike = cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern);
                predicates.add(cb.or(nameLike, skuLike, descLike));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private String normalizeSku(String sku) {
        return sku.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
