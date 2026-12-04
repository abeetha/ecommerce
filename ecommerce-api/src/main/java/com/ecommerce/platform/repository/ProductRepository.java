package com.ecommerce.platform.repository;

import com.ecommerce.platform.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    Optional<Product> findBySkuIgnoreCase(String sku);

    /**
     * Acquires row-level pessimistic write locks ordered by product ID ascending
     * to prevent overselling and avoid deadlocks under concurrent checkouts.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id IN :ids ORDER BY p.id ASC")
    List<Product> findAllByIdInForUpdate(@Param("ids") Collection<Long> ids);

    long countByActiveTrue();

    long countByActiveTrueAndStockQuantityEquals(int stockQuantity);

    long countByActiveTrueAndStockQuantityGreaterThanAndStockQuantityLessThanEqual(int minExclusive, int maxInclusive);
}
