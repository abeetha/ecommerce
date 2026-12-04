package com.ecommerce.platform.entity;

import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Fulfilment lifecycle states for a customer order with strict transition rules.
 */
public enum OrderStatus {
    PENDING,
    CONFIRMED,
    PROCESSING,
    SHIPPED,
    DELIVERED,
    CANCELLED;

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED_TRANSITIONS;

    static {
        Map<OrderStatus, Set<OrderStatus>> transitions = new EnumMap<>(OrderStatus.class);
        transitions.put(PENDING, EnumSet.of(CONFIRMED, CANCELLED));
        transitions.put(CONFIRMED, EnumSet.of(PROCESSING, CANCELLED));
        transitions.put(PROCESSING, EnumSet.of(SHIPPED, CANCELLED));
        transitions.put(SHIPPED, EnumSet.of(DELIVERED));
        transitions.put(DELIVERED, EnumSet.noneOf(OrderStatus.class));
        transitions.put(CANCELLED, EnumSet.noneOf(OrderStatus.class));
        ALLOWED_TRANSITIONS = Collections.unmodifiableMap(transitions);
    }

    public boolean canTransitionTo(OrderStatus target) {
        if (target == null) {
            return false;
        }
        return ALLOWED_TRANSITIONS.getOrDefault(this, Set.of()).contains(target);
    }

    public List<OrderStatus> allowedNextStatuses() {
        return List.copyOf(ALLOWED_TRANSITIONS.getOrDefault(this, Set.of()));
    }
}
