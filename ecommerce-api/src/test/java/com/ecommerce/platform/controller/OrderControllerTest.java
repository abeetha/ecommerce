package com.ecommerce.platform.controller;

import com.ecommerce.platform.dto.OrderCreateRequest;
import com.ecommerce.platform.dto.OrderItemRequest;
import com.ecommerce.platform.dto.OrderItemResponse;
import com.ecommerce.platform.dto.OrderResponse;
import com.ecommerce.platform.dto.OrderStatusUpdateRequest;
import com.ecommerce.platform.dto.OrderSummaryResponse;
import com.ecommerce.platform.dto.PageResponse;
import com.ecommerce.platform.entity.OrderStatus;
import com.ecommerce.platform.exception.GlobalExceptionHandler;
import com.ecommerce.platform.exception.InactiveProductException;
import com.ecommerce.platform.exception.InsufficientStockException;
import com.ecommerce.platform.exception.InvalidOrderStatusTransitionException;
import com.ecommerce.platform.exception.ResourceNotFoundException;
import com.ecommerce.platform.service.OrderService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OrderController.class)
@Import(GlobalExceptionHandler.class)
class OrderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private OrderService orderService;

    private OrderResponse sampleOrderResponse(Long id, OrderStatus status) {
        Instant now = Instant.parse("2026-11-29T10:30:00Z");
        OrderItemResponse item = new OrderItemResponse(
                100L,
                1L,
                "ProBook 15",
                "SKU-LAPTOP-01",
                new BigDecimal("1299.99"),
                2,
                new BigDecimal("2599.98")
        );
        return new OrderResponse(
                id,
                "ORD-20261129-001000",
                7L,
                "Elena Vance",
                "elena.vance@example.com",
                "+1-555-0101",
                "742 Evergreen Terrace, Austin, TX",
                new BigDecimal("2599.98"),
                new BigDecimal("2599.98"),
                status,
                status.allowedNextStatuses(),
                List.of(item),
                now,
                now
        );
    }

    private OrderCreateRequest validOrderRequest() {
        return new OrderCreateRequest(
                "Elena Vance",
                "elena.vance@example.com",
                "+1-555-0101",
                "742 Evergreen Terrace, Austin, TX",
                List.of(new OrderItemRequest(1L, 2))
        );
    }

    @Test
    void createOrderReturns201WithLocationHeader() throws Exception {
        when(orderService.createOrder(any(OrderCreateRequest.class)))
                .thenReturn(sampleOrderResponse(12L, OrderStatus.PENDING));

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validOrderRequest())))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/v1/orders/12")))
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.orderNumber").value("ORD-20261129-001000"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.totalAmount").value(2599.98))
                .andExpect(jsonPath("$.items[0].skuSnapshot").value("SKU-LAPTOP-01"));
    }

    @Test
    void createOrderReturns400OnValidationFailure() throws Exception {
        OrderCreateRequest invalid = new OrderCreateRequest(
                "",
                "not-an-email",
                "",
                "",
                List.of()
        );

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.customerName").exists())
                .andExpect(jsonPath("$.fieldErrors.customerEmail").exists())
                .andExpect(jsonPath("$.fieldErrors.items").exists());
    }

    @Test
    void createOrderReturns409WhenStockInsufficient() throws Exception {
        when(orderService.createOrder(any(OrderCreateRequest.class)))
                .thenThrow(new InsufficientStockException(1L, "SKU-LAPTOP-01", "ProBook 15", 10, 2));

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validOrderRequest())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));
    }

    @Test
    void createOrderReturns422WhenProductInactive() throws Exception {
        when(orderService.createOrder(any(OrderCreateRequest.class)))
                .thenThrow(new InactiveProductException(1L, "SKU-CABLE-LEGACY", "Legacy Adapter"));

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validOrderRequest())))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INACTIVE_PRODUCT"));
    }

    @Test
    void listOrdersReturnsPaginatedSummaries() throws Exception {
        Instant now = Instant.parse("2026-11-29T10:30:00Z");
        OrderSummaryResponse summary = new OrderSummaryResponse(
                12L,
                "ORD-20261129-001000",
                "Elena Vance",
                "elena.vance@example.com",
                "+1-555-0101",
                new BigDecimal("2599.98"),
                new BigDecimal("2599.98"),
                OrderStatus.PENDING,
                1,
                2,
                now,
                now
        );
        PageResponse<OrderSummaryResponse> page = new PageResponse<>(
                List.of(summary), 0, 15, 1, 1, true, true
        );
        when(orderService.listOrders("elena", OrderStatus.PENDING, 0, 15, "totalAmount", "desc"))
                .thenReturn(page);

        mockMvc.perform(get("/api/v1/orders")
                        .param("search", "elena")
                        .param("status", "PENDING")
                        .param("page", "0")
                        .param("size", "15")
                        .param("sortBy", "totalAmount")
                        .param("sortDir", "desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].orderNumber").value("ORD-20261129-001000"))
                .andExpect(jsonPath("$.content[0].itemCount").value(1))
                .andExpect(jsonPath("$.content[0].totalQuantity").value(2));

        verify(orderService).listOrders("elena", OrderStatus.PENDING, 0, 15, "totalAmount", "desc");
    }

    @Test
    void listOrdersReturns400OnInvalidStatusQueryParam() throws Exception {
        mockMvc.perform(get("/api/v1/orders").param("status", "UNKNOWN_STATE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void getOrderByIdReturns200WhenFound() throws Exception {
        when(orderService.getOrderById(12L)).thenReturn(sampleOrderResponse(12L, OrderStatus.CONFIRMED));

        mockMvc.perform(get("/api/v1/orders/12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.items.length()").value(1));
    }

    @Test
    void getOrderByIdReturns404WhenMissing() throws Exception {
        when(orderService.getOrderById(404L))
                .thenThrow(new ResourceNotFoundException("Order not found with id: 404"));

        mockMvc.perform(get("/api/v1/orders/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    void updateOrderStatusReturns200OnValidTransition() throws Exception {
        OrderStatusUpdateRequest request = new OrderStatusUpdateRequest(OrderStatus.CONFIRMED);
        when(orderService.updateOrderStatus(eq(12L), any(OrderStatusUpdateRequest.class)))
                .thenReturn(sampleOrderResponse(12L, OrderStatus.CONFIRMED));

        mockMvc.perform(patch("/api/v1/orders/12/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void updateOrderStatusReturns409OnInvalidTransition() throws Exception {
        OrderStatusUpdateRequest request = new OrderStatusUpdateRequest(OrderStatus.DELIVERED);
        when(orderService.updateOrderStatus(eq(12L), any(OrderStatusUpdateRequest.class)))
                .thenThrow(new InvalidOrderStatusTransitionException(OrderStatus.PENDING, OrderStatus.DELIVERED));

        mockMvc.perform(patch("/api/v1/orders/12/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    void updateOrderStatusReturns400OnInvalidEnumPayload() throws Exception {
        mockMvc.perform(patch("/api/v1/orders/12/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"NON_EXISTENT\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }
}
