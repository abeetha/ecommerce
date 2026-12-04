package com.ecommerce.platform.config;

import com.ecommerce.platform.dto.OrderCreateRequest;
import com.ecommerce.platform.dto.OrderItemRequest;
import com.ecommerce.platform.dto.OrderResponse;
import com.ecommerce.platform.dto.OrderStatusUpdateRequest;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.entity.Product;
import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.ProductRepository;
import com.ecommerce.platform.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * Development-only, idempotent sample data initializer.
 * Requires BOTH the "dev" Spring profile AND app.seed.enabled=true so demo records
 * are never inserted in production or automated test profiles.
 */
@Component
@Profile("dev")
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private record SeedProduct(
            String sku,
            String name,
            String description,
            BigDecimal price,
            int stockQuantity,
            boolean active
    ) {
    }

    private static final List<SeedProduct> SAMPLE_PRODUCTS = List.of(
            new SeedProduct(
                    "SKU-LAPTOP-PRO15",
                    "ProBook 15\" Enterprise Ultrabook",
                    "15.6-inch aluminum workstation laptop with 32GB RAM and 1TB NVMe SSD.",
                    new BigDecimal("1299.99"),
                    25,
                    true
            ),
            new SeedProduct(
                    "SKU-MONITOR-4K27",
                    "UltraSharp 27\" 4K IPS Monitor",
                    "Color-calibrated 27-inch UHD display with USB-C 90W power delivery.",
                    new BigDecimal("479.50"),
                    18,
                    true
            ),
            new SeedProduct(
                    "SKU-KEYB-MECH75",
                    "Tactile 75% Mechanical Keyboard",
                    "Hot-swappable wireless mechanical keyboard with anodized aluminum chassis.",
                    new BigDecimal("129.00"),
                    40,
                    true
            ),
            new SeedProduct(
                    "SKU-MOUSE-ERGO01",
                    "Precision Wireless Ergonomic Mouse",
                    "Multi-device low-latency optical mouse with programmable thumb wheel.",
                    new BigDecimal("69.99"),
                    8,
                    true
            ),
            new SeedProduct(
                    "SKU-DOCK-TB4PRO",
                    "Thunderbolt 4 Pro Docking Station",
                    "Dual-4K dock with 2.5Gb Ethernet, SD UHS-II reader, and 100W host charging.",
                    new BigDecimal("249.00"),
                    5,
                    true
            ),
            new SeedProduct(
                    "SKU-HEADSET-ANC2",
                    "Studio ANC Wireless Headset",
                    "Active noise-cancelling conference headset with dual-beamforming microphones.",
                    new BigDecimal("199.95"),
                    14,
                    true
            ),
            new SeedProduct(
                    "SKU-WEBCAM-4KHD",
                    "ProStream 4K Autofocus Webcam",
                    "Low-light HDR 4K webcam with magnetic privacy shutter.",
                    new BigDecimal("149.00"),
                    0,
                    true
            ),
            new SeedProduct(
                    "SKU-CABLE-LEGACY",
                    "Legacy Mini-DisplayPort to VGA Adapter",
                    "Discontinued display adapter kept in catalog for historical order reference.",
                    new BigDecimal("24.99"),
                    12,
                    false
            )
    );

    private final ProductRepository productRepository;
    private final CustomerOrderRepository orderRepository;
    private final OrderService orderService;

    public DevDataSeeder(
            ProductRepository productRepository,
            CustomerOrderRepository orderRepository,
            OrderService orderService
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    public void seed() {
        int insertedProducts = seedProducts();
        int insertedOrders = seedInitialOrders();
        if (insertedProducts > 0 || insertedOrders > 0) {
            log.info("Development data seed completed: {} product(s) and {} order(s) created.",
                    insertedProducts, insertedOrders);
        } else {
            log.debug("Development data seed skipped: sample records already present.");
        }
    }

    private int seedProducts() {
        int created = 0;
        for (SeedProduct spec : SAMPLE_PRODUCTS) {
            if (!productRepository.existsBySkuIgnoreCase(spec.sku())) {
                Product product = new Product(
                        spec.sku(),
                        spec.name(),
                        spec.description(),
                        spec.price(),
                        spec.stockQuantity(),
                        spec.active()
                );
                productRepository.save(product);
                created++;
            }
        }
        return created;
    }

    private int seedInitialOrders() {
        if (orderRepository.count() > 0) {
            return 0;
        }

        int created = 0;

        Optional<Product> laptop = productRepository.findBySkuIgnoreCase("SKU-LAPTOP-PRO15");
        Optional<Product> monitor = productRepository.findBySkuIgnoreCase("SKU-MONITOR-4K27");
        Optional<Product> keyboard = productRepository.findBySkuIgnoreCase("SKU-KEYB-MECH75");
        Optional<Product> mouse = productRepository.findBySkuIgnoreCase("SKU-MOUSE-ERGO01");
        Optional<Product> dock = productRepository.findBySkuIgnoreCase("SKU-DOCK-TB4PRO");
        Optional<Product> headset = productRepository.findBySkuIgnoreCase("SKU-HEADSET-ANC2");

        // Order 1: PENDING
        if (isOrderable(laptop, 1) && isOrderable(keyboard, 1)) {
            orderService.createOrder(new OrderCreateRequest(
                    "Elena Vance",
                    "elena.vance@example.com",
                    "+1-555-0101",
                    "742 Evergreen Terrace, Suite 400, Austin, TX 78701",
                    List.of(
                            new OrderItemRequest(laptop.get().getId(), 1),
                            new OrderItemRequest(keyboard.get().getId(), 1)
                    )
            ));
            created++;
        }

        // Order 2: PROCESSING
        if (isOrderable(monitor, 2)) {
            OrderResponse order = orderService.createOrder(new OrderCreateRequest(
                    "Marcus Chen",
                    "marcus.chen@example.com",
                    "+1-555-0102",
                    "1200 Market Street, Floor 9, San Francisco, CA 94102",
                    List.of(new OrderItemRequest(monitor.get().getId(), 2))
            ));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.CONFIRMED));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.PROCESSING));
            created++;
        }

        // Order 3: DELIVERED
        if (isOrderable(headset, 1) && isOrderable(mouse, 2)) {
            OrderResponse order = orderService.createOrder(new OrderCreateRequest(
                    "Priya Nair",
                    "priya.nair@example.com",
                    "+1-555-0103",
                    "88 Pine Avenue, Unit 12B, Seattle, WA 98101",
                    List.of(
                            new OrderItemRequest(headset.get().getId(), 1),
                            new OrderItemRequest(mouse.get().getId(), 2)
                    )
            ));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.CONFIRMED));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.PROCESSING));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.SHIPPED));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.DELIVERED));
            created++;
        }

        // Order 4: CANCELLED (verifies stock restoration path in dev data as well)
        if (isOrderable(dock, 1)) {
            OrderResponse order = orderService.createOrder(new OrderCreateRequest(
                    "David Alvarez",
                    "david.alvarez@example.com",
                    "+1-555-0104",
                    "350 Fifth Avenue, Suite 2100, New York, NY 10118",
                    List.of(new OrderItemRequest(dock.get().getId(), 1))
            ));
            orderService.updateOrderStatus(order.id(), new OrderStatusUpdateRequest(OrderStatus.CANCELLED));
            created++;
        }

        return created;
    }

    private boolean isOrderable(Optional<Product> productOpt, int quantity) {
        return productOpt
                .filter(Product::isActive)
                .filter(product -> product.getStockQuantity() >= quantity)
                .isPresent();
    }
}
