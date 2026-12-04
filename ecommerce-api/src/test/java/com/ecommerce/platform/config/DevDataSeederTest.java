package com.ecommerce.platform.config;

import com.ecommerce.platform.repository.CustomerOrderRepository;
import com.ecommerce.platform.repository.ProductRepository;
import com.ecommerce.platform.service.OrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DevDataSeederTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CustomerOrderRepository orderRepository;

    @Mock
    private OrderService orderService;

    @Test
    void seederIsGuardedByDevProfileAndAppSeedEnabledProperty() {
        Profile profile = DevDataSeeder.class.getAnnotation(Profile.class);
        ConditionalOnProperty conditional = DevDataSeeder.class.getAnnotation(ConditionalOnProperty.class);

        assertThat(profile).isNotNull();
        assertThat(profile.value()).containsExactly("dev");

        assertThat(conditional).isNotNull();
        assertThat(conditional.prefix()).isEqualTo("app.seed");
        assertThat(conditional.name()).containsExactly("enabled");
        assertThat(conditional.havingValue()).isEqualTo("true");
    }

    @Test
    void seedIsIdempotentWhenDataAlreadyExists() {
        when(productRepository.existsBySkuIgnoreCase(anyString())).thenReturn(true);
        when(orderRepository.count()).thenReturn(4L);

        DevDataSeeder seeder = new DevDataSeeder(productRepository, orderRepository, orderService);
        seeder.seed();

        verify(productRepository, never()).save(any());
        verify(orderService, never()).createOrder(any());
        verify(orderService, never()).updateOrderStatus(any(), any());
    }
}
