package com.ecommerce.platform.repository;

import com.ecommerce.platform.entity.CustomerOrder;
import com.ecommerce.platform.entity.OrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {

    @EntityGraph(attributePaths = {"items", "items.product"})
    Optional<CustomerOrder> findWithItemsById(Long id);

    @Query(value = "SELECT nextval('order_number_seq')", nativeQuery = true)
    Long nextOrderSequenceValue();

    long countByStatus(OrderStatus status);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM CustomerOrder o WHERE o.status <> :excludedStatus")
    BigDecimal sumTotalAmountByStatusNot(@Param("excludedStatus") OrderStatus excludedStatus);

    List<CustomerOrder> findTop5ByOrderByCreatedAtDesc();
}
