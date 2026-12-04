package com.ecommerce.platform.integration;

import com.ecommerce.platform.config.DevDataSeeder;
import com.ecommerce.platform.dto.OrderCreateRequest;
import com.ecommerce.platform.dto.OrderItemRequest;
import com.ecommerce.platform.dto.OrderResponse;
import com.ecommerce.platform.dto.OrderStatusUpdateRequest;
import com.ecommerce.platform.dto.ProductCreateRequest;
import com.ecommerce.platform.dto.ProductResponse;
import com.ecommerce.platform.dto.ProductStatusUpdateRequest;
import com.ecommerce.platform.dto.ProductUpdateRequest;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.CustomerRepository;
import com.ecommerce.platform.repository.OrderItemRepository;
import com.ecommerce.platform.repository.ProductRepository;
import com.ecommerce.platform.service.OrderService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
class EcommerceApiIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private CustomerOrderRepository orderRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private ApplicationContext applicationContext;

    @BeforeEach
    void cleanDatabase() {
        orderItemRepository.deleteAll();
        orderRepository.deleteAll();
        customerRepository.deleteAll();
        productRepository.deleteAll();
    }

    private ProductResponse createProductViaApi(
            String sku,
            String name,
            String price,
            int stock,
            Boolean active
    ) throws Exception {
        ProductCreateRequest request = new ProductCreateRequest(
                sku,
                name,
                name + " description",
                new BigDecimal(price),
                stock,
                active
        );
        MvcResult result = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.LOCATION))
                .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), ProductResponse.class);
    }

    private OrderResponse createOrderViaApi(OrderCreateRequest request) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.LOCATION))
                .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), OrderResponse.class);
    }

    @Test
    void productCrudLifecycleAndDuplicateSkuProtection() throws Exception {
        ProductResponse created = createProductViaApi("sku-int-001", "Integration Laptop", "1499.95", 20, true);
        assertThat(created.sku()).isEqualTo("SKU-INT-001");
        assertThat(created.active()).isTrue();

        // Duplicate SKU (case-insensitive) is rejected with 409
        ProductCreateRequest duplicate = new ProductCreateRequest(
                "SKU-INT-001", "Duplicate Laptop", null, new BigDecimal("999.00"), 5, true
        );
        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicate)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SKU"));

        // Fetch by ID
        mockMvc.perform(get("/api/v1/products/{id}", created.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Integration Laptop"))
                .andExpect(jsonPath("$.stockQuantity").value(20));

        // Update product via PUT
        ProductUpdateRequest updateRequest = new ProductUpdateRequest(
                "SKU-INT-001",
                "Integration Laptop Gen 2",
                "Updated enterprise workstation",
                new BigDecimal("1599.00"),
                15,
                true
        );
        mockMvc.perform(put("/api/v1/products/{id}", created.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Integration Laptop Gen 2"))
                .andExpect(jsonPath("$.price").value(1599.00))
                .andExpect(jsonPath("$.stockQuantity").value(15));

        // Search and filter via GET list
        mockMvc.perform(get("/api/v1/products")
                        .param("search", "Gen 2")
                        .param("active", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id").value(created.id()));

        // Deactivate via PATCH status
        mockMvc.perform(patch("/api/v1/products/{id}/status", created.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ProductStatusUpdateRequest(false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Active-only filter now excludes deactivated product
        mockMvc.perform(get("/api/v1/products").param("active", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));
    }

    @Test
    void orderCreationReducesStockAndPreservesImmutablePriceSnapshots() throws Exception {
        ProductResponse laptop = createProductViaApi("SKU-ORD-01", "Workstation Laptop", "1000.00", 10, true);
        ProductResponse mouse = createProductViaApi("SKU-ORD-02", "Ergonomic Mouse", "45.50", 5, true);

        // Include duplicate lines for laptop (2 + 1 = 3) and 2 mice
        OrderCreateRequest orderRequest = new OrderCreateRequest(
                "Elena Vance",
                "Elena.Vance@Example.com",
                "+1-555-0101",
                "742 Evergreen Terrace, Austin, TX",
                List.of(
                        new OrderItemRequest(laptop.id(), 2),
                        new OrderItemRequest(mouse.id(), 2),
                        new OrderItemRequest(laptop.id(), 1)
                )
        );

        OrderResponse order = createOrderViaApi(orderRequest);
        assertThat(order.orderNumber()).startsWith("ORD-");
        assertThat(order.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(order.customerEmail()).isEqualTo("elena.vance@example.com");
        assertThat(order.subtotal()).isEqualByComparingTo("3091.00");
        assertThat(order.totalAmount()).isEqualByComparingTo("3091.00");
        assertThat(order.items()).hasSize(2);

        // Verify stock was reduced in PostgreSQL
        assertThat(productRepository.findById(laptop.id()).orElseThrow().getStockQuantity()).isEqualTo(7);
        assertThat(productRepository.findById(mouse.id()).orElseThrow().getStockQuantity()).isEqualTo(3);

        // Change laptop price afterwards and verify historical order price snapshot stays immutable
        ProductUpdateRequest priceChange = new ProductUpdateRequest(
                "SKU-ORD-01", "Workstation Laptop", "Price increased", new BigDecimal("1250.00"), 7, true
        );
        mockMvc.perform(put("/api/v1/products/{id}", laptop.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(priceChange)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/orders/{id}", order.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(3091.00))
                .andExpect(jsonPath("$.items[?(@.skuSnapshot=='SKU-ORD-01')].unitPriceSnapshot").value(1000.00));

        // Verify order list endpoint returns summary with counts
        mockMvc.perform(get("/api/v1/orders").param("search", "elena").param("status", "PENDING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].itemCount").value(2))
                .andExpect(jsonPath("$.content[0].totalQuantity").value(5));
    }

    @Test
    void insufficientStockAndInactiveProductsAreRejectedWithoutStockMutation() throws Exception {
        ProductResponse limited = createProductViaApi("SKU-LIM-01", "Limited GPU", "899.00", 3, true);
        ProductResponse inactive = createProductViaApi("SKU-INA-01", "Retired Adapter", "19.99", 10, false);

        // Single line exceeds stock
        OrderCreateRequest exceedDirect = new OrderCreateRequest(
                "Alex Rivera", "alex@example.com", "+1-555-0199", "100 Main St",
                List.of(new OrderItemRequest(limited.id(), 4))
        );
        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(exceedDirect)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));

        // Duplicate lines combined exceed stock (2 + 2 = 4 > 3)
        OrderCreateRequest exceedCombined = new OrderCreateRequest(
                "Alex Rivera", "alex@example.com", "+1-555-0199", "100 Main St",
                List.of(
                        new OrderItemRequest(limited.id(), 2),
                        new OrderItemRequest(limited.id(), 2)
                )
        );
        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(exceedCombined)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));

        // Inactive product rejected with 422
        OrderCreateRequest inactiveOrder = new OrderCreateRequest(
                "Alex Rivera", "alex@example.com", "+1-555-0199", "100 Main St",
                List.of(new OrderItemRequest(inactive.id(), 1))
        );
        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(inactiveOrder)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INACTIVE_PRODUCT"));

        // Stock and order count untouched
        assertThat(productRepository.findById(limited.id()).orElseThrow().getStockQuantity()).isEqualTo(3);
        assertThat(productRepository.findById(inactive.id()).orElseThrow().getStockQuantity()).isEqualTo(10);
        assertThat(orderRepository.count()).isZero();
    }

    @Test
    void cancellationRestoresReservedStockAndTerminalStateRejectsFurtherChanges() throws Exception {
        ProductResponse dock = createProductViaApi("SKU-DOCK-01", "Thunderbolt Dock", "250.00", 10, true);

        OrderResponse order = createOrderViaApi(new OrderCreateRequest(
                "Priya Nair", "priya@example.com", "+1-555-0123", "88 Pine Ave",
                List.of(new OrderItemRequest(dock.id(), 4))
        ));
        assertThat(productRepository.findById(dock.id()).orElseThrow().getStockQuantity()).isEqualTo(6);

        // PENDING -> CONFIRMED (stock remains deducted)
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CONFIRMED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        assertThat(productRepository.findById(dock.id()).orElseThrow().getStockQuantity()).isEqualTo(6);

        // CONFIRMED -> CANCELLED (stock restored atomically)
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CANCELLED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.allowedNextStatuses", hasSize(0)));
        assertThat(productRepository.findById(dock.id()).orElseThrow().getStockQuantity()).isEqualTo(10);

        // CANCELLED -> CONFIRMED rejected with 409
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CONFIRMED))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    void invalidOrderStatusTransitionsAreRejectedAndShippedCannotBeCancelled() throws Exception {
        ProductResponse keyboard = createProductViaApi("SKU-KEYB-01", "Mechanical Keyboard", "150.00", 10, true);

        OrderResponse order = createOrderViaApi(new OrderCreateRequest(
                "Marcus Chen", "marcus@example.com", "+1-555-0144", "1200 Market St",
                List.of(new OrderItemRequest(keyboard.id(), 2))
        ));
        assertThat(productRepository.findById(keyboard.id()).orElseThrow().getStockQuantity()).isEqualTo(8);

        // Invalid skip: PENDING -> SHIPPED
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.SHIPPED))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

        // Invalid skip: PENDING -> DELIVERED
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.DELIVERED))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

        // Valid progression: PENDING -> CONFIRMED -> PROCESSING -> SHIPPED
        for (OrderStatus next : List.of(OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED)) {
            mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(next))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(next.name()));
        }

        // SHIPPED -> CANCELLED must be rejected and stock must stay deducted
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CANCELLED))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
        assertThat(productRepository.findById(keyboard.id()).orElseThrow().getStockQuantity()).isEqualTo(8);

        // SHIPPED -> DELIVERED succeeds, then DELIVERED -> CANCELLED rejected
        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.DELIVERED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));

        mockMvc.perform(patch("/api/v1/orders/{id}/status", order.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CANCELLED))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    void dashboardMetricsAndOpenApiDocsReturnAccurateData() throws Exception {
        ProductResponse healthy = createProductViaApi("SKU-DASH-01", "Healthy Monitor", "300.00", 25, true);
        ProductResponse lowStock = createProductViaApi("SKU-DASH-02", "Low Stock Headset", "100.00", 5, true);
        createProductViaApi("SKU-DASH-03", "Out Of Stock Cam", "80.00", 0, true);
        createProductViaApi("SKU-DASH-04", "Inactive Cable", "15.00", 20, false);

        // Pending order: 300.00
        createOrderViaApi(new OrderCreateRequest(
                "User One", "one@example.com", "+1-555-0001", "Addr 1",
                List.of(new OrderItemRequest(healthy.id(), 1))
        ));

        // Cancelled order: 100.00 (excluded from totalRevenue, stock restored to 5)
        OrderResponse cancelled = createOrderViaApi(new OrderCreateRequest(
                "User Two", "two@example.com", "+1-555-0002", "Addr 2",
                List.of(new OrderItemRequest(lowStock.id(), 1))
        ));
        mockMvc.perform(patch("/api/v1/orders/{id}/status", cancelled.id())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new OrderStatusUpdateRequest(OrderStatus.CANCELLED))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/dashboard/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(4))
                .andExpect(jsonPath("$.activeProducts").value(3))
                .andExpect(jsonPath("$.lowStockProducts").value(1))
                .andExpect(jsonPath("$.outOfStockProducts").value(1))
                .andExpect(jsonPath("$.totalOrders").value(2))
                .andExpect(jsonPath("$.pendingOrders").value(1))
                .andExpect(jsonPath("$.totalRevenue").value(300.00))
                .andExpect(jsonPath("$.ordersByStatus.PENDING").value(1))
                .andExpect(jsonPath("$.ordersByStatus.CANCELLED").value(1))
                .andExpect(jsonPath("$.recentOrders", hasSize(2)));

        // Verify OpenAPI spec endpoint exposes all implemented paths
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("/api/v1/products")))
                .andExpect(content().string(containsString("/api/v1/orders")))
                .andExpect(content().string(containsString("/api/v1/dashboard/metrics")));
    }

    @Test
    void devDataSeederIsDisabledInTestProfileAndIdempotentWhenExecutedTwice() {
        assertThat(applicationContext.getBeansOfType(DevDataSeeder.class)).isEmpty();

        DevDataSeeder seeder = new DevDataSeeder(productRepository, orderRepository, orderService);
        seeder.seed();

        long firstProductCount = productRepository.count();
        long firstOrderCount = orderRepository.count();
        int firstLaptopStock = productRepository.findBySkuIgnoreCase("SKU-LAPTOP-PRO15")
                .orElseThrow().getStockQuantity();

        assertThat(firstProductCount).isEqualTo(8);
        assertThat(firstOrderCount).isEqualTo(4);
        assertThat(firstLaptopStock).isEqualTo(24);

        // Execute second time and assert complete idempotency
        seeder.seed();

        assertThat(productRepository.count()).isEqualTo(firstProductCount);
        assertThat(orderRepository.count()).isEqualTo(firstOrderCount);
        assertThat(productRepository.findBySkuIgnoreCase("SKU-LAPTOP-PRO15")
                .orElseThrow().getStockQuantity()).isEqualTo(firstLaptopStock);
    }
}
