package com.ecommerce.platform.service;

import com.ecommerce.platform.dto.OrderCreateRequest;
import com.ecommerce.platform.dto.OrderItemRequest;
import com.ecommerce.platform.dto.OrderResponse;
import com.ecommerce.platform.dto.OrderStatusUpdateRequest;
import com.ecommerce.platform.dto.OrderSummaryResponse;
import com.ecommerce.platform.dto.PageResponse;
import com.ecommerce.platform.entity.Customer;
import com.ecommerce.platform.entity.CustomerOrder;
import com.ecommerce.platform.entity.OrderItem;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.entity.Product;
import com.ecommerce.platform.exception.InactiveProductException;
import com.ecommerce.platform.exception.InsufficientStockException;
import com.ecommerce.platform.exception.InvalidOrderStatusTransitionException;
import com.ecommerce.platform.exception.ResourceNotFoundException;
import com.ecommerce.platform.mapper.OrderMapper;
import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.CustomerRepository;
import com.ecommerce.platform.repository.OrderItemRepository;
import com.ecommerce.platform.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private CustomerOrderRepository orderRepository;

    @Mock
    private OrderItemRepository orderItemRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CustomerRepository customerRepository;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orderRepository,
                orderItemRepository,
                productRepository,
                customerRepository,
                new OrderMapper()
        );
    }

    private Product buildProduct(Long id, String sku, String name, String price, int stock, boolean active) {
        Product product = new Product(sku, name, null, new BigDecimal(price), stock, active);
        ReflectionTestUtils.setField(product, "id", id);
        return product;
    }

    @Test
    @SuppressWarnings("unchecked")
    void createOrderLocksInAscendingOrderAggregatesDuplicateLinesDeductsStockAndSnapshotsPrices() {
        Product p1 = buildProduct(1L, "SKU-001", "Laptop", "1000.00", 10, true);
        Product p2 = buildProduct(2L, "SKU-002", "Mouse", "50.00", 5, true);

        // Pass product IDs out of order and duplicate product 1 across two lines
        OrderCreateRequest request = new OrderCreateRequest(
                "  Elena Vance ",
                " Elena.Vance@Example.com ",
                " +1-555-0101 ",
                " 742 Evergreen Terrace ",
                List.of(
                        new OrderItemRequest(2L, 2),
                        new OrderItemRequest(1L, 1),
                        new OrderItemRequest(1L, 2)
                )
        );

        when(productRepository.findAllByIdInForUpdate(List.of(1L, 2L))).thenReturn(List.of(p1, p2));
        when(customerRepository.findByEmailIgnoreCase("elena.vance@example.com")).thenReturn(Optional.empty());
        when(customerRepository.save(any(Customer.class))).thenAnswer(inv -> {
            Customer c = inv.getArgument(0);
            ReflectionTestUtils.setField(c, "id", 44L);
            return c;
        });
        when(orderRepository.nextOrderSequenceValue()).thenReturn(1005L);
        when(orderRepository.saveAndFlush(any(CustomerOrder.class))).thenAnswer(inv -> {
            CustomerOrder o = inv.getArgument(0);
            ReflectionTestUtils.setField(o, "id", 88L);
            return o;
        });

        OrderResponse response = orderService.createOrder(request);

        ArgumentCaptor<Collection<Long>> lockIdsCaptor = ArgumentCaptor.forClass(Collection.class);
        verify(productRepository).findAllByIdInForUpdate(lockIdsCaptor.capture());
        assertThat(lockIdsCaptor.getValue()).containsExactly(1L, 2L);

        // Stock deducted accurately (p1: 10 - 3 = 7, p2: 5 - 2 = 3)
        assertThat(p1.getStockQuantity()).isEqualTo(7);
        assertThat(p2.getStockQuantity()).isEqualTo(3);

        // Totals and snapshots verified: (2 * 50) + (3 * 1000) = 3100.00
        assertThat(response.id()).isEqualTo(88L);
        assertThat(response.orderNumber()).matches("ORD-\\d{8}-001005");
        assertThat(response.customerEmail()).isEqualTo("elena.vance@example.com");
        assertThat(response.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(response.subtotal()).isEqualByComparingTo("3100.00");
        assertThat(response.totalAmount()).isEqualByComparingTo("3100.00");
        assertThat(response.items()).hasSize(2);
    }

    @Test
    void createOrderRejectsInsufficientStockIncludingDuplicateLinesWithoutMutatingStock() {
        Product p1 = buildProduct(1L, "SKU-001", "Laptop", "1000.00", 3, true);

        OrderCreateRequest request = new OrderCreateRequest(
                "Elena Vance",
                "elena@example.com",
                "+1-555-0101",
                "Austin, TX",
                List.of(new OrderItemRequest(1L, 2), new OrderItemRequest(1L, 2))
        );

        when(productRepository.findAllByIdInForUpdate(List.of(1L))).thenReturn(List.of(p1));

        assertThatThrownBy(() -> orderService.createOrder(request))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Requested: 4, available: 3");

        assertThat(p1.getStockQuantity()).isEqualTo(3);
        verify(orderRepository, never()).saveAndFlush(any());
    }

    @Test
    void createOrderRejectsInactiveProduct() {
        Product inactive = buildProduct(5L, "SKU-OLD", "Old Cable", "15.00", 10, false);
        OrderCreateRequest request = new OrderCreateRequest(
                "Elena Vance",
                "elena@example.com",
                "+1-555-0101",
                "Austin, TX",
                List.of(new OrderItemRequest(5L, 1))
        );

        when(productRepository.findAllByIdInForUpdate(List.of(5L))).thenReturn(List.of(inactive));

        assertThatThrownBy(() -> orderService.createOrder(request))
                .isInstanceOf(InactiveProductException.class);
        assertThat(inactive.getStockQuantity()).isEqualTo(10);
        verify(orderRepository, never()).saveAndFlush(any());
    }

    @Test
    void createOrderRejectsMissingProduct() {
        OrderCreateRequest request = new OrderCreateRequest(
                "Elena Vance",
                "elena@example.com",
                "+1-555-0101",
                "Austin, TX",
                List.of(new OrderItemRequest(999L, 1))
        );

        when(productRepository.findAllByIdInForUpdate(List.of(999L))).thenReturn(List.of());

        assertThatThrownBy(() -> orderService.createOrder(request))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void updateOrderStatusRestoresStockWhenTransitioningToCancelled() {
        Product p1 = buildProduct(1L, "SKU-001", "Laptop", "1000.00", 6, true);
        Customer customer = new Customer("Elena", "elena@example.com", "+1-555-0101");
        CustomerOrder order = new CustomerOrder(
                "ORD-20261129-001001", customer, "Elena", "elena@example.com", "+1-555-0101", "Austin"
        );
        ReflectionTestUtils.setField(order, "id", 10L);
        order.addItem(new OrderItem(p1, 4));

        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(productRepository.findAllByIdInForUpdate(List.of(1L))).thenReturn(List.of(p1));
        when(orderRepository.saveAndFlush(order)).thenReturn(order);

        OrderResponse updated = orderService.updateOrderStatus(10L, new OrderStatusUpdateRequest(OrderStatus.CANCELLED));

        assertThat(updated.status()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(updated.allowedNextStatuses()).isEmpty();
        assertThat(p1.getStockQuantity()).isEqualTo(10);
        verify(productRepository).saveAll(List.of(p1));
    }

    @Test
    void updateOrderStatusRejectsInvalidTransitionWithoutRestoringStock() {
        Product p1 = buildProduct(1L, "SKU-001", "Laptop", "1000.00", 6, true);
        Customer customer = new Customer("Elena", "elena@example.com", "+1-555-0101");
        CustomerOrder order = new CustomerOrder(
                "ORD-20261129-001002", customer, "Elena", "elena@example.com", "+1-555-0101", "Austin"
        );
        ReflectionTestUtils.setField(order, "id", 11L);
        order.setStatus(OrderStatus.SHIPPED);
        order.addItem(new OrderItem(p1, 4));

        when(orderRepository.findWithItemsById(11L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> orderService.updateOrderStatus(11L, new OrderStatusUpdateRequest(OrderStatus.CANCELLED)))
                .isInstanceOf(InvalidOrderStatusTransitionException.class)
                .hasMessageContaining("SHIPPED")
                .hasMessageContaining("CANCELLED");

        assertThat(p1.getStockQuantity()).isEqualTo(6);
        verify(productRepository, never()).findAllByIdInForUpdate(anyList());
        verify(orderRepository, never()).saveAndFlush(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void listOrdersAttachesAggregatedItemCounts() {
        Customer customer = new Customer("Elena", "elena@example.com", "+1-555-0101");
        CustomerOrder order = new CustomerOrder(
                "ORD-20261129-001003", customer, "Elena", "elena@example.com", "+1-555-0101", "Austin"
        );
        ReflectionTestUtils.setField(order, "id", 21L);

        OrderItemRepository.OrderItemCountProjection projection =
                mock(OrderItemRepository.OrderItemCountProjection.class);
        when(projection.getOrderId()).thenReturn(21L);
        when(projection.getItemCount()).thenReturn(2L);
        when(projection.getTotalQuantity()).thenReturn(5L);

        when(orderRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(order)));
        when(orderItemRepository.summarizeByOrderIds(List.of(21L))).thenReturn(List.of(projection));

        PageResponse<OrderSummaryResponse> page = orderService.listOrders(
                "elena", OrderStatus.PENDING, 0, 20, "createdAt", "desc"
        );

        assertThat(page.content()).hasSize(1);
        assertThat(page.content().getFirst().itemCount()).isEqualTo(2);
        assertThat(page.content().getFirst().totalQuantity()).isEqualTo(5);
    }
}
