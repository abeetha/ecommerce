package com.ecommerce.platform.controller;

import com.ecommerce.platform.dto.DashboardMetricsResponse;
import com.ecommerce.platform.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard", description = "Operational KPIs, inventory alerts, and order fulfilment summary endpoints")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/metrics")
    @Operation(
            summary = "Get dashboard metrics",
            description = "Returns product inventory totals, order counts by status, non-cancelled revenue, and the five most recent orders."
    )
    @ApiResponse(responseCode = "200", description = "Dashboard metrics retrieved successfully")
    public ResponseEntity<DashboardMetricsResponse> getDashboardMetrics() {
        return ResponseEntity.ok(dashboardService.getDashboardMetrics());
    }
}
