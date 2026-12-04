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
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final DateTimeFormatter ORDER_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "orderNumber", "customerName", "totalAmount", "status", "createdAt", "updatedAt"
    );

    private final CustomerOrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final OrderMapper orderMapper;

    public OrderService(
            CustomerOrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            CustomerRepository customerRepository,
            OrderMapper orderMapper
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.orderMapper = orderMapper;
    }

    /**
     * Atomically validates stock under row-level pessimistic write locks, computes authoritative
     * prices from the database, deducts inventory, persists customer/order/items, and returns the created order.
     */
    @Transactional
    public OrderResponse createOrder(OrderCreateRequest request) {
        // Aggregate duplicate product lines so stock validation cannot be bypassed
        Map<Long, Integer> requestedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest itemReq : request.items()) {
            requestedQuantities.merge(itemReq.productId(), itemReq.quantity(), Integer::sum);
        }

        // Lock products in deterministic ascending ID order to avoid deadlocks
        List<Long> sortedProductIds = new ArrayList<>(new TreeSet<>(requestedQuantities.keySet()));
        List<Product> lockedProducts = productRepository.findAllByIdInForUpdate(sortedProductIds);
        Map<Long, Product> productMap = lockedProducts.stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        // Validate existence, active state, and sufficient stock before mutating anything
        for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
            Long productId = entry.getKey();
            int requestedQty = entry.getValue();
            Product product = productMap.get(productId);

            if (product == null) {
                throw new ResourceNotFoundException("Product not found with id: " + productId);
            }
            if (!product.isActive()) {
                throw new InactiveProductException(product.getId(), product.getSku(), product.getName());
            }
            if (product.getStockQuantity() < requestedQty) {
                throw new InsufficientStockException(
                        product.getId(),
                        product.getSku(),
                        product.getName(),
                        requestedQty,
                        product.getStockQuantity()
                );
            }
        }

        String trimmedName = request.customerName().trim();
        String normalizedEmail = request.customerEmail().trim().toLowerCase(Locale.ROOT);
        String trimmedPhone = request.customerPhone().trim();
        String trimmedAddress = request.shippingAddress().trim();

        Customer customer = upsertCustomer(trimmedName, normalizedEmail, trimmedPhone);
        String orderNumber = generateOrderNumber();

        CustomerOrder order = new CustomerOrder(
                orderNumber,
                customer,
                trimmedName,
                normalizedEmail,
                trimmedPhone,
                trimmedAddress
        );

        // Construct immutable line item snapshots from DB prices and deduct inventory atomically
        for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
            Product product = productMap.get(entry.getKey());
            int qty = entry.getValue();

            product.reduceStock(qty);
            order.addItem(new OrderItem(product, qty));
        }

        productRepository.saveAll(lockedProducts);
        CustomerOrder savedOrder = orderRepository.saveAndFlush(order);
        return orderMapper.toDetailResponse(savedOrder);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryResponse> listOrders(
            String search,
            OrderStatus status,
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

        Specification<CustomerOrder> spec = buildSpecification(search, status);
        Page<CustomerOrder> orderPage = orderRepository.findAll(spec, pageable);

        Map<Long, OrderItemRepository.OrderItemCountProjection> countMap = fetchItemCounts(orderPage.getContent());

        Page<OrderSummaryResponse> mapped = orderPage.map(order -> {
            OrderItemRepository.OrderItemCountProjection summary = countMap.get(order.getId());
            int itemCount = summary != null ? summary.getItemCount().intValue() : 0;
            int totalQty = summary != null ? summary.getTotalQuantity().intValue() : 0;
            return orderMapper.toSummaryResponse(order, itemCount, totalQty);
        });
        return PageResponse.from(mapped);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {
        CustomerOrder order = orderRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
        return orderMapper.toDetailResponse(order);
    }

    /**
     * Validates the status state machine transition and safely restores reserved stock
     * within the same transaction when an order transitions to CANCELLED.
     */
    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatusUpdateRequest request) {
        CustomerOrder order = orderRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        OrderStatus currentStatus = order.getStatus();
        OrderStatus targetStatus = request.status();

        if (!currentStatus.canTransitionTo(targetStatus)) {
            throw new InvalidOrderStatusTransitionException(currentStatus, targetStatus);
        }

        if (targetStatus == OrderStatus.CANCELLED) {
            restoreStockForOrder(order);
        }

        order.setStatus(targetStatus);
        CustomerOrder updated = orderRepository.saveAndFlush(order);
        return orderMapper.toDetailResponse(updated);
    }

    private void restoreStockForOrder(CustomerOrder order) {
        Map<Long, Integer> quantitiesToRestore = new LinkedHashMap<>();
        for (OrderItem item : order.getItems()) {
            quantitiesToRestore.merge(item.getProduct().getId(), item.getQuantity(), Integer::sum);
        }

        if (quantitiesToRestore.isEmpty()) {
            return;
        }

        List<Long> sortedProductIds = new ArrayList<>(new TreeSet<>(quantitiesToRestore.keySet()));
        List<Product> lockedProducts = productRepository.findAllByIdInForUpdate(sortedProductIds);
        for (Product product : lockedProducts) {
            Integer qty = quantitiesToRestore.get(product.getId());
            if (qty != null && qty > 0) {
                product.restoreStock(qty);
            }
        }
        productRepository.saveAll(lockedProducts);
    }

    private Customer upsertCustomer(String fullName, String email, String phone) {
        return customerRepository.findByEmailIgnoreCase(email)
                .map(existing -> {
                    existing.setFullName(fullName);
                    existing.setPhone(phone);
                    return customerRepository.save(existing);
                })
                .orElseGet(() -> customerRepository.save(new Customer(fullName, email, phone)));
    }

    private String generateOrderNumber() {
        Long seq = orderRepository.nextOrderSequenceValue();
        String datePart = LocalDate.now(ZoneOffset.UTC).format(ORDER_DATE_FMT);
        return String.format("ORD-%s-%06d", datePart, seq);
    }

    private Map<Long, OrderItemRepository.OrderItemCountProjection> fetchItemCounts(List<CustomerOrder> orders) {
        if (orders.isEmpty()) {
            return Map.of();
        }
        List<Long> ids = orders.stream().map(CustomerOrder::getId).toList();
        return orderItemRepository.summarizeByOrderIds(ids).stream()
                .collect(Collectors.toMap(
                        OrderItemRepository.OrderItemCountProjection::getOrderId,
                        Function.identity()
                ));
    }

    private Specification<CustomerOrder> buildSpecification(String search, OrderStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                Predicate orderNumLike = cb.like(cb.lower(root.get("orderNumber")), pattern);
                Predicate nameLike = cb.like(cb.lower(root.get("customerName")), pattern);
                Predicate emailLike = cb.like(cb.lower(root.get("customerEmail")), pattern);
                predicates.add(cb.or(orderNumLike, nameLike, emailLike));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
