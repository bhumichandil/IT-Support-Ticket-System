
package com.itsupport.service;

import java.util.Map;

import org.springframework.stereotype.Service;

import com.itsupport.model.User;
import com.itsupport.repository.TicketRepository;

@Service
public class EmployeeDashboardService {

    private final TicketRepository ticketRepository;

    public EmployeeDashboardService(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    public Map<String, Long> getDashboardStats(User employee) {

        String employeeId = employee.getId();

        return Map.of(
                "totalTickets",
                ticketRepository.countByEmployeeId(employeeId),

                "openTickets",
                ticketRepository.countByEmployeeIdAndStatus(employeeId, "OPEN"),

                "inProgressTickets",
                ticketRepository.countByEmployeeIdAndStatus(employeeId, "IN_PROGRESS"),

                "resolvedTickets",
                ticketRepository.countByEmployeeIdAndStatus(employeeId, "RESOLVED")
        );
    }
}
