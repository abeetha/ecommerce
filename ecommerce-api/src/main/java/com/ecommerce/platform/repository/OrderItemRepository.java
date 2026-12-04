package com.ecommerce.platform.repository;

import com.ecommerce.platform.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    interface OrderItemCountProjection {
        Long getOrderId();
        Long getItemCount();
        Long getTotalQuantity();
    }

    @Query("""
            SELECT oi.order.id AS orderId,
                   COUNT(oi.id) AS itemCount,
                   COALESCE(SUM(oi.quantity), 0) AS totalQuantity
            FROM OrderItem oi
            WHERE oi.order.id IN :orderIds
            GROUP BY oi.order.id
            """)
    List<OrderItemCountProjection> summarizeByOrderIds(@Param("orderIds") Collection<Long> orderIds);
}
