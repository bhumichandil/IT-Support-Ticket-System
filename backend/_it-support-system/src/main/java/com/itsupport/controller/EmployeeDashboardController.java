
package com.itsupport.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import com.itsupport.model.User;
import com.itsupport.service.EmployeeDashboardService;

@RestController
@RequestMapping("/api/employee/dashboard")
public class EmployeeDashboardController {

    private final EmployeeDashboardService dashboardService;

    public EmployeeDashboardController(
            EmployeeDashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping("/stats")
    public Map<String, Long> getDashboardStats(
            Authentication authentication) {

        User employee = (User) authentication.getPrincipal();

        return dashboardService.getDashboardStats(employee);
    }
}
